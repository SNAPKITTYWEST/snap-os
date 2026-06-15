//! `bifrost-attest` CLI — seal and verify snap-os epoch attestations.
//!
//! # Usage
//!
//! ```sh
//! # Seal an epoch root (generates a fresh key if none provided)
//! bifrost-attest seal --epoch 42 --head-cid <HEX> --out attestation_42.json
//!
//! # Seal with a specific key (32-byte hex in a file)
//! bifrost-attest seal --epoch 42 --head-cid <HEX> --key-file /secure/attest.key --out attestation_42.json
//!
//! # Verify
//! bifrost-attest verify --attestation attestation_42.json --root-key <HEX_PUBKEY>
//! ```

use std::fs;
use std::path::PathBuf;

use bifrost_attest::{
    seal_attestation, verify_attestation, AttestationEnvelope, KernelMeasurement,
};
use clap::{Parser, Subcommand};
use ed25519_dalek::{SigningKey, VerifyingKey};
use rand::rngs::OsRng;

#[derive(Parser)]
#[command(
    name    = "bifrost-attest",
    version = env!("CARGO_PKG_VERSION"),
    about   = "Snap-OS epoch attestation sealing and verification"
)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Seal an epoch root into a signed AttestationEnvelope
    Seal {
        /// Epoch number
        #[arg(long)]
        epoch: u64,

        /// Hex CID of the Merkle DAG root for this epoch (bifrost chain head)
        #[arg(long)]
        head_cid: String,

        /// Output file path for the JSON attestation
        #[arg(long)]
        out: PathBuf,

        /// Path to a file containing a hex-encoded Ed25519 signing key (32 bytes / 64 hex chars).
        /// If omitted, a fresh key is generated and the verifying key is printed to stderr.
        #[arg(long)]
        key_file: Option<PathBuf>,

        /// Hex CID of the previous attestation envelope, for chaining
        #[arg(long)]
        prev_cid: Option<String>,
    },

    /// Verify an AttestationEnvelope against a trusted root public key
    Verify {
        /// Path to the attestation JSON file
        #[arg(long)]
        attestation: PathBuf,

        /// Hex-encoded Ed25519 verifying key (32 bytes / 64 hex chars)
        #[arg(long)]
        root_key: String,
    },
}

fn main() -> anyhow::Result<()> {
    let cli = Cli::parse();

    match cli.command {
        Command::Seal { epoch, head_cid, out, key_file, prev_cid } => {
            let signing_key = match key_file {
                Some(path) => load_signing_key(&path)?,
                None => {
                    let key = SigningKey::generate(&mut OsRng);
                    eprintln!(
                        "info: generated fresh signing key — verifying key: {}",
                        hex::encode(key.verifying_key().as_bytes())
                    );
                    key
                }
            };

            // TODO (production): read live PCR values and dm-verity root.
            let msmt = KernelMeasurement::zeroed();

            let envelope = seal_attestation(epoch, &head_cid, msmt, prev_cid, &signing_key)?;
            let json = serde_json::to_string_pretty(&envelope)?;
            fs::write(&out, &json)?;
            println!(
                "sealed  epoch={epoch}  signing_key_cid={}  → {}",
                envelope.signing_key_cid,
                out.display()
            );
        }

        Command::Verify { attestation, root_key } => {
            let json = fs::read_to_string(&attestation)?;
            let env: AttestationEnvelope = serde_json::from_str(&json)?;
            let vk = parse_verifying_key(&root_key)?;

            match verify_attestation(&env, &vk) {
                Ok(()) => println!(
                    "VALID   epoch={}  signing_key_cid={}",
                    env.payload.epoch, env.signing_key_cid
                ),
                Err(e) => {
                    eprintln!("INVALID epoch={}  reason={e}", env.payload.epoch);
                    std::process::exit(1);
                }
            }
        }
    }

    Ok(())
}

// ── helpers ───────────────────────────────────────────────────────────────────

fn load_signing_key(path: &PathBuf) -> anyhow::Result<SigningKey> {
    let raw_text = fs::read_to_string(path)?;
    let hex = raw_text.trim();
    let bytes = hex::decode(hex)?;
    if bytes.len() != 32 {
        anyhow::bail!("signing key must be 32 bytes (64 hex chars), got {}", bytes.len());
    }
    let mut arr = [0u8; 32];
    arr.copy_from_slice(&bytes);
    Ok(SigningKey::from_bytes(&arr))
}

fn parse_verifying_key(hex_str: &str) -> anyhow::Result<VerifyingKey> {
    let bytes = hex::decode(hex_str.trim())?;
    if bytes.len() != 32 {
        anyhow::bail!("verifying key must be 32 bytes (64 hex chars), got {}", bytes.len());
    }
    let mut arr = [0u8; 32];
    arr.copy_from_slice(&bytes);
    VerifyingKey::from_bytes(&arr).map_err(|e| anyhow::anyhow!("invalid Ed25519 key: {e}"))
}
