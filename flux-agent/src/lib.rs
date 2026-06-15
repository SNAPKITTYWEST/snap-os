pub mod engine;
pub mod gateway;
pub mod plan;
pub mod profile;
pub mod seal;

pub use plan::ActionPlan;
pub use profile::{Employment, FinancialGoal, PersonProfile};

use soulvm::BifrostBridge;

/// Consult Flux: reason over a profile, seal the result, return the plan.
/// This is the single entry point. The WORM chain records every consultation.
pub fn consult(profile: &PersonProfile, bridge: Option<&BifrostBridge>) -> ActionPlan {
    let mut plan = engine::reason(profile);

    if let Some(b) = bridge {
        plan.consultation_cid = seal::seal_consultation(profile, &plan, b);
    }

    plan
}
