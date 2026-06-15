use serde::{Deserialize, Serialize};

/// What Flux gives back to the person.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActionPlan {
    /// The primary financial instrument or pathway.
    pub instrument:         String,
    /// Ordered, plain-language steps. No jargon.
    pub steps:              Vec<Step>,
    /// Honest estimate. "2–4 weeks", "same day", etc.
    pub estimated_timeline: String,
    /// CID of the sealed consultation on the Bifrost chain.
    /// Set after sealing — empty string until then.
    pub consultation_cid:   String,
    /// Blockers the person needs to resolve first.
    pub blockers:           Vec<String>,
    /// The next thing to do. Always one sentence.
    pub first_action:       String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Step {
    pub order:       usize,
    pub action:      String,
    pub where_to_go: String, // URL, office, phone number
    pub cost_gbp:    Option<u32>,
    pub unlocks:     String, // what this step makes possible
}

impl ActionPlan {
    pub fn new(instrument: impl Into<String>, timeline: impl Into<String>) -> Self {
        Self {
            instrument:         instrument.into(),
            steps:              Vec::new(),
            estimated_timeline: timeline.into(),
            consultation_cid:   String::new(),
            blockers:           Vec::new(),
            first_action:       String::new(),
        }
    }

    pub fn step(
        mut self,
        action: impl Into<String>,
        where_to_go: impl Into<String>,
        cost_gbp: Option<u32>,
        unlocks: impl Into<String>,
    ) -> Self {
        let order = self.steps.len() + 1;
        self.steps.push(Step {
            order,
            action:      action.into(),
            where_to_go: where_to_go.into(),
            cost_gbp,
            unlocks:     unlocks.into(),
        });
        self
    }

    pub fn blocker(mut self, b: impl Into<String>) -> Self {
        self.blockers.push(b.into());
        self
    }

    pub fn first(mut self, action: impl Into<String>) -> Self {
        self.first_action = action.into();
        self
    }
}
