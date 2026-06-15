use craft_crypto::emoji::EmojiScript;
use soul_bus::SoulBus;
use soulvm::BifrostBridge;

use crate::{consult, profile::PersonProfile};

/// FluxGateway — wires the flux reasoning engine into the SoulBus as a
/// registered soul, so other souls can dispatch financial consultations
/// through the standard bus interface.
pub struct FluxGateway {
    bus:    SoulBus,
    bridge: BifrostBridge,
}

/// The gateway occupies u64::MAX so it never collides with user souls.
const GATEWAY_SOUL_ID: u64 = u64::MAX;

/// Minimal EmojiScript identity function: push 0, return.
const IDENTITY_SOURCE: &str = "🔢0 ↩️";

impl FluxGateway {
    pub fn new(bus: SoulBus, bridge: BifrostBridge) -> Self {
        Self { bus, bridge }
    }

    /// Register the gateway soul on the bus and load an identity function
    /// so it is alive and callable.
    pub fn register(&self) -> Result<(), soul_bus::BusError> {
        self.bus.spawn_soul(GATEWAY_SOUL_ID, Some(self.bridge.clone()))?;
        self.bus
            .load(GATEWAY_SOUL_ID, &EmojiScript, IDENTITY_SOURCE)
            .map(|_| ())
    }

    /// Deserialise a PersonProfile from JSON, run Flux reasoning, seal the
    /// consultation to the WORM chain, and return the ActionPlan as JSON.
    pub fn consult_json(&self, profile_json: &str) -> Result<String, String> {
        let profile: PersonProfile =
            serde_json::from_str(profile_json).map_err(|e| e.to_string())?;

        let plan = consult(&profile, Some(&self.bridge));

        serde_json::to_string(&plan).map_err(|e| e.to_string())
    }

    /// Returns true if the gateway soul is alive on the bus.
    pub fn is_alive(&self) -> bool {
        self.bus.soul_alive(GATEWAY_SOUL_ID)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use bifrost::seal::Bifrost;
    use soulvm::BifrostBridge;
    use crate::profile::{Employment, FinancialGoal};

    fn setup() -> (FluxGateway, tempfile::TempDir) {
        let dir = tempfile::tempdir().unwrap();
        let bridge = BifrostBridge::new(Bifrost::open(dir.path()).unwrap());
        let bus    = SoulBus::new();
        let gw     = FluxGateway::new(bus, bridge);
        (gw, dir)
    }

    fn unbanked_profile_json() -> String {
        let profile = PersonProfile {
            name:              "Test User".into(),
            postcode:          None,
            has_ni_number:     true,
            has_uk_address:    true,
            has_bank_account:  false,
            employment:        Employment::Unemployed,
            monthly_income_gbp: None,
            goal:              FinancialGoal::OpenBankAccount,
            context:           None,
        };
        serde_json::to_string(&profile).unwrap()
    }

    #[test]
    fn gateway_registers_on_bus() {
        let (gw, _dir) = setup();
        gw.register().expect("register should succeed");
    }

    #[test]
    fn gateway_consult_returns_plan_json() {
        let (gw, _dir) = setup();
        gw.register().unwrap();
        let json = gw.consult_json(&unbanked_profile_json()).expect("consult should succeed");
        let v: serde_json::Value = serde_json::from_str(&json).unwrap();
        assert!(v.get("instrument").is_some(), "plan missing instrument: {json}");
    }

    #[test]
    fn gateway_seals_to_chain() {
        let (gw, _dir) = setup();
        gw.register().unwrap();
        let json = gw.consult_json(&unbanked_profile_json()).unwrap();
        let v: serde_json::Value = serde_json::from_str(&json).unwrap();
        let cid = v["consultation_cid"].as_str().unwrap_or("");
        assert!(cid.starts_with("flux:"), "cid should start with flux: got {cid}");
    }

    #[test]
    fn gateway_is_alive_after_register() {
        let (gw, _dir) = setup();
        assert!(!gw.is_alive(), "should not be alive before register");
        gw.register().unwrap();
        assert!(gw.is_alive(), "should be alive after register");
    }
}
