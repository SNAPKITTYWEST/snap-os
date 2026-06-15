/// Seal a Flux consultation to the Bifrost WORM chain.
///
/// The person's profile + plan are hashed together and sealed as a
/// CapTransfer event — the person receives a "consultation capability"
/// that is their permanent proof of record, owned by them, on the chain.
///
/// object_id = FNV64 of profile.name + plan.instrument
/// This is deterministic: the same person + instrument always seals the
/// same object_id, making duplicate consultations idempotent on the chain.

use sha2::{Digest, Sha256};
use soulvm::BifrostBridge;
use silverback::capability::{Cap, CapType, Rights};

use crate::plan::ActionPlan;
use crate::profile::PersonProfile;

pub fn seal_consultation(
    profile: &PersonProfile,
    plan: &ActionPlan,
    bridge: &BifrostBridge,
) -> String {
    let object_id = consultation_object_id(profile, plan);
    let rights    = consultation_rights();

    let cap = Cap {
        cap_type:  CapType::SoulCap,
        object_id,
        rights,
        badge:     plan.steps.len() as u64,
        sealed:    false,
    };

    // soul_id = FNV64 of the person's name — deterministic, no PII stored on chain
    let soul_id = fnv64(profile.name.as_bytes());
    bridge.seal_cap_transfer(soul_id, &cap);

    // Return the CID of the object as the consultation receipt
    format!("flux:{}", hex::encode(object_id.to_le_bytes()))
}

/// Rights granted to a consultation cap:
/// read (they can prove it) + invoke (they can act on it).
/// No write, no delegate, no seal — the chain is the authority, not the person.
fn consultation_rights() -> Rights {
    Rights(0b0000_0101) // read=1, invoke=1
}

fn consultation_object_id(profile: &PersonProfile, plan: &ActionPlan) -> u64 {
    let mut h = Sha256::new();
    h.update(profile.name.as_bytes());
    h.update(b":");
    h.update(plan.instrument.as_bytes());
    let bytes = h.finalize();
    u64::from_le_bytes(bytes[..8].try_into().unwrap())
}

fn fnv64(data: &[u8]) -> u64 {
    data.iter().fold(0xcbf29ce484222325u64, |h, b| {
        (h ^ u64::from(*b)).wrapping_mul(0x100000001b3)
    })
}
