use flux_agent::{consult, Employment, FinancialGoal, PersonProfile};

fn unbanked_with_ni() -> PersonProfile {
    PersonProfile {
        name:               "Test Person".into(),
        postcode:           Some("E1 6RF".into()),
        has_ni_number:      true,
        has_uk_address:     true,
        has_bank_account:   false,
        employment:         Employment::Unemployed,
        monthly_income_gbp: None,
        goal:               FinancialGoal::OpenBankAccount,
        context:            None,
    }
}

#[test]
fn unbanked_person_gets_bank_account_plan() {
    let profile = unbanked_with_ni();
    let plan = consult(&profile, None);
    assert_eq!(plan.instrument, "Basic Bank Account");
    assert!(!plan.steps.is_empty(), "plan must have steps");
    assert!(!plan.first_action.is_empty(), "must have a first action");
    // Monzo must be in the first step — fastest path for someone with NI
    assert!(
        plan.steps[0].where_to_go.contains("monzo"),
        "first step should point to Monzo"
    );
}

#[test]
fn no_identity_gets_ni_first() {
    let profile = PersonProfile {
        name:               "No ID Person".into(),
        postcode:           None,
        has_ni_number:      false,
        has_uk_address:     false,
        has_bank_account:   false,
        employment:         Employment::Unknown,
        monthly_income_gbp: None,
        goal:               FinancialGoal::Unknown,
        context:            None,
    };
    let plan = consult(&profile, None);
    assert_eq!(plan.instrument, "Identity Establishment");
    assert!(plan.blockers.len() >= 2, "should report both blockers");
    assert!(plan.steps[0].where_to_go.contains("gov.uk"));
}

#[test]
fn self_employed_gets_business_credit_path() {
    let profile = PersonProfile {
        name:               "Freelancer".into(),
        postcode:           Some("M1 1AE".into()),
        has_ni_number:      true,
        has_uk_address:     true,
        has_bank_account:   true,
        employment:         Employment::SelfEmployed,
        monthly_income_gbp: Some(2000),
        goal:               FinancialGoal::BuildBusinessCredit,
        context:            None,
    };
    let plan = consult(&profile, None);
    assert_eq!(plan.instrument, "Business Credit via Companies House");
    assert!(plan.steps.iter().any(|s| s.cost_gbp == Some(12)),
        "Companies House registration fee should be shown");
    assert!(!plan.first_action.is_empty());
}

#[test]
fn emergency_plan_has_freephone() {
    let profile = PersonProfile {
        name:               "Emergency".into(),
        postcode:           Some("B1 1BB".into()),
        has_ni_number:      true,
        has_uk_address:     true,
        has_bank_account:   true,
        employment:         Employment::Unemployed,
        monthly_income_gbp: None,
        goal:               FinancialGoal::EmergencyFund,
        context:            Some("facing eviction this week".into()),
    };
    let plan = consult(&profile, None);
    assert_eq!(plan.instrument, "Emergency Financial Support");
    // Turn2us freephone must be in step 1
    assert!(
        plan.steps[0].where_to_go.contains("0808"),
        "emergency plan must show freephone in first step"
    );
    assert!(plan.steps[0].cost_gbp.is_none(), "emergency help is free");
}

#[test]
fn plan_seals_when_bridge_provided() {
    use bifrost::seal::Bifrost;
    use tempfile::tempdir;

    let dir    = tempdir().unwrap();
    let bifrost = Bifrost::open(dir.path()).expect("bifrost init");
    let bridge  = soulvm::BifrostBridge::new(bifrost);

    let profile = unbanked_with_ni();
    let plan    = consult(&profile, Some(&bridge));

    assert!(
        plan.consultation_cid.starts_with("flux:"),
        "sealed plan must have a flux: CID — got: {}",
        plan.consultation_cid
    );
}
