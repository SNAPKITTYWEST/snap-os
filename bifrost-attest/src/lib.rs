//! `bifrost-attest` — Ed25519 sealing of snap-os epoch roots.
//!
//! # What this is
//! At the end of each epoch, the snap-os WORM chain has a Merkle DAG root
//! (the `epoch_root_cid`).  This crate signs that root together with a
//! `KernelMeasurement` (TPM PCR digest + dm-verity root + bootloader hash)
//! into an `AttestationEnvelope`, chains it to the previous attestation,
//! and emits a JSON file that any verifier can check offline.
//!
//! # Production upgrade path
//! - Replace `serde_json::to_vec` with DAG-CBOR (`ciborium`) for IPLD compat.
//! - Back the `SigningKey` with a TPM2 `TPM2_Sign` call via `tss-esapi`.
//! - Read live PCR values from `/sys/class/tpm/tpm0/pcr-sha256/*`.
//! - Read dm-verity root from `dmsetup table /dev/mapper/worm`.

use std::time::{SystemTime, UNIX_EPOCH};

use bifrost::{
    error::BifrostError,
    event::Cid,
    worm::WormFs,
};
use ed25519_dalek::{Signature, Signer, SigningKey, Verifier, VerifyingKey};
use serde::{Deserialize, Serialize};
use thiserror::Error;

// ── KernelMeasurement ─────────────────────────────────────────────────────────

/// Hardware measurements that bind an attestation to a specific kernel + firmware.
///
/// All fields are 32-byte blake3 digests.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct KernelMeasurement {
    /// blake3(concat of TPM PCR 0..7 SHA-256 values).
    pub pcr_digest:      [u8; 32],
    /// dm-verity root hash of the `/worm` device-mapper target.
    pub dm_verity_root:  [u8; 32],
    /// blake3(bootloader.elf) — measured before control is transferred to the kernel.
    pub bootloader_hash: [u8; 32],
}

impl KernelMeasurement {
    /// Zero-filled measurement — for testing and CI environments without TPM.
    pub fn zeroed() -> Self {
        Self {
            pcr_digest:      [0u8; 32],
            dm_verity_root:  [0u8; 32],
            bootloader_hash: [0u8; 32],
        }
    }

    /// Synthesise a fake measurement from a seed byte (useful in property tests).
    pub fn from_seed(seed: u8) -> Self {
        Self {
            pcr_digest:      [seed; 32],
            dm_verity_root:  [seed.wrapping_add(1); 32],
            bootloader_hash: [seed.wrapping_add(2); 32],
        }
    }
}

// ── AttestationPayload ────────────────────────────────────────────────────────

/// The signed content of an attestation (before the signature is added).
#[derive(Serialize, Deserialize)]
pub struct AttestationPayload {
    /// Monotonically increasing epoch counter.
    pub epoch:                u64,
    /// Hex CID of the Merkle DAG root sealed in bifrost for this epoch.
    pub epoch_root_cid:       String,
    /// Unix epoch in milliseconds at sealing time.
    pub timestamp:            u64,
    /// TPM / dm-verity / bootloader hashes at sealing time.
    pub kernel_measurement:   KernelMeasurement,
    /// Hex CID of the previous `AttestationEnvelope` — chains attestations
    /// into a hash-linked sequence.  `None` for the first attestation.
    pub prev_attestation_cid: Option<String>,
}

// ── AttestationEnvelope ───────────────────────────────────────────────────────

/// A sealed, signed epoch attestation.
#[derive(Serialize, Deserialize)]
pub struct AttestationEnvelope {
    pub payload:         AttestationPayload,
    /// Hex-encoded Ed25519 signature (64 bytes) over `serde_json::to_vec(&payload)`.
    pub signature:       String,
    /// `hex(blake3(verifying_key.as_bytes()))` — key fingerprint for
    /// locating the verifying key in WORM_FS.
    pub signing_key_cid: String,
}

// ── AttestError ───────────────────────────────────────────────────────────────

#[derive(Debug, Error)]
pub enum AttestError {
    #[error("JSON: {0}")]
    Json(#[from] serde_json::Error),

    #[error("signature verification failed: {0}")]
    SigVerify(String),

    #[error("WORM store: {0}")]
    WormStore(String),

    #[error("system time error: {0}")]
    Time(String),
}

// ── seal_attestation ──────────────────────────────────────────────────────────

/// Sign `epoch_root_cid` + `kernel_msmt` and emit an `AttestationEnvelope`.
///
/// The payload is serialised as JSON (field order is stable — serde struct
/// order), signed with Ed25519, and the verifying key's blake3 fingerprint
/// is embedded so verifiers can look up the key in WORM_FS.
///
/// # Production note
/// `signing_key` should be loaded from a TPM-backed keystore.  This function
/// does not access hardware; the caller is responsible for key provisioning.
pub fn seal_attestation(
    epoch:          u64,
    epoch_root_cid: &str,
    kernel_msmt:    KernelMeasurement,
    prev_cid:       Option<String>,
    signing_key:    &SigningKey,
) -> Result<AttestationEnvelope, AttestError> {
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| AttestError::Time(e.to_string()))?
        .as_millis() as u64;

    let payload = AttestationPayload {
        epoch,
        epoch_root_cid: epoch_root_cid.to_string(),
        timestamp,
        kernel_measurement:   kernel_msmt,
        prev_attestation_cid: prev_cid,
    };

    let payload_bytes = serde_json::to_vec(&payload)?;
    let sig: Signature = signing_key.sign(&payload_bytes);
    let signing_key_cid = hex::encode(
        blake3::hash(signing_key.verifying_key().as_bytes()).as_bytes()
    );

    Ok(AttestationEnvelope {
        payload,
        signature: hex::encode(sig.to_bytes()),
        signing_key_cid,
    })
}

// ── verify_attestation ────────────────────────────────────────────────────────

/// Verify an `AttestationEnvelope` against a trusted root verifying key.
///
/// Checks performed:
/// 1. The `signing_key_cid` in the envelope matches `blake3(trusted_root_key)`.
/// 2. The Ed25519 signature over `JSON(payload)` verifies under `trusted_root_key`.
///
/// **WORM containment** (verifying that the key is sealed in WORM_FS and that
/// `epoch_root_cid` is a real chain head) is the caller's responsibility —
/// use `bifrost::worm::WormFs::is_sealed` and `bifrost::dag::DagStore::get`.
///
/// **Kernel measurement** comparison against golden PCR/dm-verity values is
/// also the caller's responsibility (golden values are environment-specific).
pub fn verify_attestation(
    env:              &AttestationEnvelope,
    trusted_root_key: &VerifyingKey,
) -> Result<(), AttestError> {
    // 1. Key fingerprint must match envelope
    let expected_cid = hex::encode(
        blake3::hash(trusted_root_key.as_bytes()).as_bytes()
    );
    if env.signing_key_cid != expected_cid {
        return Err(AttestError::SigVerify(format!(
            "key CID mismatch — envelope has {}, expected {}",
            env.signing_key_cid, expected_cid
        )));
    }

    // 2. Ed25519 signature over JSON(payload)
    let payload_bytes = serde_json::to_vec(&env.payload)?;
    let sig_bytes = hex::decode(&env.signature)
        .map_err(|e| AttestError::SigVerify(format!("hex decode: {e}")))?;
    if sig_bytes.len() != 64 {
        return Err(AttestError::SigVerify(format!(
            "signature must be 64 bytes, got {}", sig_bytes.len()
        )));
    }
    let mut arr = [0u8; 64];
    arr.copy_from_slice(&sig_bytes);
    let sig = Signature::from_bytes(&arr);
    trusted_root_key
        .verify(&payload_bytes, &sig)
        .map_err(|e| AttestError::SigVerify(e.to_string()))
}

// ── WORM-backed pk wire ───────────────────────────────────────────────────────

/// Seal the Ed25519 verifying key bytes into `worm` so that `signing_key_cid`
/// in every attestation envelope is a live, resolvable WORM reference.
///
/// **Must be called before `seal_attestation`** (or use `seal_attestation_wired`
/// which calls this automatically).
///
/// Idempotent: re-sealing the same key is safe (same CID, WormViolation ignored).
pub fn seal_pk_into_worm(signing_key: &SigningKey, worm: &WormFs) -> Result<Cid, AttestError> {
    let vk_bytes = signing_key.verifying_key().as_bytes().to_vec();
    match worm.seal_blob(&vk_bytes, None) {
        Ok(cid) => Ok(cid),
        Err(BifrostError::WormViolation { .. }) => {
            // Already sealed — CID is deterministic, recompute without re-write.
            Ok(Cid::of(&vk_bytes))
        }
        Err(e) => Err(AttestError::WormStore(e.to_string())),
    }
}

/// `seal_attestation` + automatic pk sealing in one call.
///
/// Seals the verifying key into `worm`, then calls `seal_attestation`.
/// Use this as the primary entry point when a live `WormFs` is available.
pub fn seal_attestation_wired(
    epoch:          u64,
    epoch_root_cid: &str,
    kernel_msmt:    KernelMeasurement,
    prev_cid:       Option<String>,
    signing_key:    &SigningKey,
    worm:           &WormFs,
) -> Result<AttestationEnvelope, AttestError> {
    seal_pk_into_worm(signing_key, worm)?;
    seal_attestation(epoch, epoch_root_cid, kernel_msmt, prev_cid, signing_key)
}

/// Verify an attestation by reading the verifying key **from WORM_FS**.
///
/// Trust chain:
/// 1. Parse `signing_key_cid` from the envelope.
/// 2. `worm.read_blob(signing_key_cid)` → 32 raw key bytes (integrity-checked).
/// 3. Reconstruct `VerifyingKey` from those bytes.
/// 4. Check fingerprint: `blake3(vk_bytes) == signing_key_cid` (WORM read implies this).
/// 5. Verify Ed25519 signature over `JSON(payload)`.
///
/// This closes the full chain: envelope → WORM CID → sealed key bytes → sig check.
pub fn verify_attestation_wired(
    env:  &AttestationEnvelope,
    worm: &WormFs,
) -> Result<(), AttestError> {
    let cid = Cid::from_hex(&env.signing_key_cid)
        .map_err(|e| AttestError::SigVerify(format!("signing_key_cid is not valid hex: {e}")))?;

    let vk_bytes = worm.read_blob(&cid)
        .map_err(|e| AttestError::WormStore(format!("key not in WORM: {e}")))?;

    if vk_bytes.len() != 32 {
        return Err(AttestError::SigVerify(format!(
            "verifying key must be 32 bytes, got {}", vk_bytes.len()
        )));
    }
    let mut arr = [0u8; 32];
    arr.copy_from_slice(&vk_bytes);
    let vk = VerifyingKey::from_bytes(&arr)
        .map_err(|e| AttestError::SigVerify(format!("invalid Ed25519 key in WORM: {e}")))?;

    verify_attestation(env, &vk)
}

// ── Tests ─────────────────────────────────────────────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;
    use ed25519_dalek::SigningKey;
    use rand::rngs::OsRng;

    fn fresh_key() -> SigningKey {
        SigningKey::generate(&mut OsRng)
    }

    fn fake_cid(seed: u8) -> String {
        hex::encode(blake3::hash(&[seed; 32]).as_bytes())
    }

    #[test]
    fn seal_and_verify_roundtrip() {
        let sk = fresh_key();
        let env = seal_attestation(
            1, &fake_cid(0), KernelMeasurement::zeroed(), None, &sk,
        ).unwrap();
        verify_attestation(&env, &sk.verifying_key()).unwrap();
    }

    #[test]
    fn verify_fails_on_wrong_key() {
        let sk = fresh_key();
        let wrong = fresh_key();
        let env = seal_attestation(
            1, &fake_cid(0), KernelMeasurement::zeroed(), None, &sk,
        ).unwrap();
        let err = verify_attestation(&env, &wrong.verifying_key()).unwrap_err();
        assert!(matches!(err, AttestError::SigVerify(_)));
    }

    #[test]
    fn chained_attestations_have_prev_cid() {
        let sk = fresh_key();
        let first = seal_attestation(
            0, &fake_cid(0), KernelMeasurement::zeroed(), None, &sk,
        ).unwrap();

        // Compute the CID of the first envelope (hash of its JSON)
        let first_bytes = serde_json::to_vec(&first).unwrap();
        let first_cid   = hex::encode(blake3::hash(&first_bytes).as_bytes());

        let second = seal_attestation(
            1, &fake_cid(1), KernelMeasurement::from_seed(42),
            Some(first_cid.clone()), &sk,
        ).unwrap();

        assert_eq!(second.payload.prev_attestation_cid, Some(first_cid));
        verify_attestation(&second, &sk.verifying_key()).unwrap();
    }

    #[test]
    fn tampered_payload_fails_verify() {
        let sk = fresh_key();
        let mut env = seal_attestation(
            5, &fake_cid(0), KernelMeasurement::zeroed(), None, &sk,
        ).unwrap();
        env.payload.epoch = 999; // tamper
        let err = verify_attestation(&env, &sk.verifying_key()).unwrap_err();
        assert!(matches!(err, AttestError::SigVerify(_)));
    }

    // ── WORM-backed pk wire tests ──────────────────────────────────────────────

    fn open_worm() -> (WormFs, tempfile::TempDir) {
        let dir = tempfile::tempdir().unwrap();
        let w = WormFs::open(&dir.path().join("worm")).unwrap();
        (w, dir)
    }

    #[test]
    fn seal_pk_into_worm_stores_key() {
        let sk = fresh_key();
        let (worm, _dir) = open_worm();

        let cid = seal_pk_into_worm(&sk, &worm).unwrap();

        // Key bytes are retrievable from WORM
        let bytes = worm.read_blob(&cid).unwrap();
        assert_eq!(bytes, sk.verifying_key().as_bytes());
    }

    #[test]
    fn seal_pk_into_worm_is_idempotent() {
        let sk = fresh_key();
        let (worm, _dir) = open_worm();

        let cid1 = seal_pk_into_worm(&sk, &worm).unwrap();
        let cid2 = seal_pk_into_worm(&sk, &worm).unwrap(); // second call — no panic
        assert_eq!(cid1, cid2);
    }

    #[test]
    fn seal_attestation_wired_seals_key_and_verifies() {
        let sk = fresh_key();
        let (worm, _dir) = open_worm();

        let env = seal_attestation_wired(
            1, &fake_cid(0), KernelMeasurement::zeroed(), None, &sk, &worm,
        ).unwrap();

        // Verify using only WORM — no trusted_root_key argument
        verify_attestation_wired(&env, &worm).unwrap();
    }

    #[test]
    fn verify_wired_fails_when_key_not_in_worm() {
        let sk = fresh_key();
        let (worm, _dir) = open_worm();

        // Seal WITHOUT putting key in WORM
        let env = seal_attestation(
            1, &fake_cid(0), KernelMeasurement::zeroed(), None, &sk,
        ).unwrap();

        let err = verify_attestation_wired(&env, &worm).unwrap_err();
        assert!(matches!(err, AttestError::WormStore(_)));
    }

    #[test]
    fn verify_wired_fails_on_tampered_payload() {
        let sk = fresh_key();
        let (worm, _dir) = open_worm();

        let mut env = seal_attestation_wired(
            2, &fake_cid(0), KernelMeasurement::zeroed(), None, &sk, &worm,
        ).unwrap();
        env.payload.epoch = 999; // tamper

        let err = verify_attestation_wired(&env, &worm).unwrap_err();
        assert!(matches!(err, AttestError::SigVerify(_)));
    }

    #[test]
    fn bifrost_open_seals_node_pubkey() {
        use bifrost::seal::Bifrost;
        use tempfile::tempdir;

        let dir = tempdir().unwrap();
        let b = Bifrost::open(dir.path()).unwrap();
        let cid = b.pubkey_cid();

        // The node's verifying key must be readable from WORM
        let bytes = b.worm.read_blob(&cid).unwrap();
        assert_eq!(bytes, b.pubkey().0.as_ref());
    }
}
