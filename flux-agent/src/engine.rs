/// The Flux rule engine.
///
/// Maps a PersonProfile to an ActionPlan using Ahmad's decision lattice —
/// the same logic as governance/trust.pl but for financial inclusion.
/// No LLM required in Sprint 1. CIPHER wires in Sprint 2.

use crate::plan::ActionPlan;
use crate::profile::{Employment, FinancialGoal, PersonProfile};

pub fn reason(profile: &PersonProfile) -> ActionPlan {
    // ── Gate 1: Identity anchor ────────────────────────────────────────────
    // Without NI + address, almost nothing in the UK financial system opens.
    // First job is to get them both.
    if !profile.has_ni_number && !profile.has_uk_address {
        return ActionPlan::new("Identity Establishment", "4–12 weeks")
            .blocker("No National Insurance number on record")
            .blocker("No verified UK address")
            .step(
                "Apply for a National Insurance number",
                "https://www.gov.uk/apply-national-insurance-number",
                None,
                "Unlocks employment, benefits, banking, and tax registration",
            )
            .step(
                "Register with a GP to establish proof of address",
                "https://www.nhs.uk/nhs-services/gps/how-to-register-with-a-gp-surgery/",
                None,
                "GP letter is accepted proof of address by most UK banks",
            )
            .first("Apply for your National Insurance number today — it is free and is the key to everything else.");
    }

    if !profile.has_ni_number {
        return ActionPlan::new("NI Number First", "2–6 weeks")
            .blocker("No National Insurance number")
            .step(
                "Apply for your National Insurance number",
                "https://www.gov.uk/apply-national-insurance-number",
                None,
                "Required for all UK banking, employment, and benefits",
            )
            .first("Apply for your NI number — it is free and takes 2–6 weeks.");
    }

    if !profile.has_uk_address {
        return ActionPlan::new("Address Verification", "1–2 weeks")
            .blocker("No verified UK address for ID purposes")
            .step(
                "Register with a GP or contact your local council for a letter of residence",
                "https://www.gov.uk/find-local-council",
                None,
                "Proof of address unlocks bank account applications",
            )
            .first("Contact your local council — they can provide a proof of address letter.");
    }

    // ── Gate 2: Bank account ───────────────────────────────────────────────
    if profile.is_unbanked() {
        return unbanked_plan(profile);
    }

    // ── Gate 3: Goal-specific pathways ────────────────────────────────────
    match &profile.goal {
        FinancialGoal::BuildBusinessCredit | FinancialGoal::RegisterCompany => {
            business_credit_plan(profile)
        }
        FinancialGoal::AccessGrant => grant_plan(profile),
        FinancialGoal::StartSaving => savings_plan(profile),
        FinancialGoal::TaxCompliance => tax_plan(profile),
        FinancialGoal::EmergencyFund => emergency_plan(profile),
        FinancialGoal::OpenBankAccount => unbanked_plan(profile),
        FinancialGoal::Unknown => {
            // Default: stabilise first
            ActionPlan::new("Financial Foundation", "2–4 weeks")
                .step(
                    "Open a basic bank account — no credit check required",
                    "https://www.monzo.com | https://www.co-operativebank.co.uk/products/bank-accounts/cashminder",
                    None,
                    "Receives payments, Direct Debits, and salary",
                )
                .step(
                    "Join DevFlow Finance to access grants and community funding",
                    "https://opencollective.com/snap-kitty-infrastructure-netw",
                    None,
                    "Community treasury, fiscal sponsorship, UK grant access",
                )
                .first("Open a basic bank account — Monzo and Co-op Cashminder require only your NI number and address.")
        }
    }
}

fn unbanked_plan(profile: &PersonProfile) -> ActionPlan {
    let mut plan = ActionPlan::new("Basic Bank Account", "Same day to 1 week");

    // Monzo works with NI number alone — no credit check, no minimum balance
    plan = plan.step(
        "Apply for a Monzo account on your phone",
        "https://monzo.com/i/account",
        None,
        "Full UK bank account, debit card, FSCS protected up to £85,000",
    );

    // Co-op Cashminder is the gold standard for people with no credit history
    plan = plan.step(
        "Apply for Co-op Cashminder as a backup — designed for unbanked people",
        "https://www.co-operativebank.co.uk/products/bank-accounts/cashminder",
        None,
        "Accepts people with no credit history, no minimum balance required",
    );

    if profile.has_ni_number {
        plan = plan.step(
            "Use your NI number as your primary ID for both applications",
            "https://www.gov.uk/national-insurance/your-national-insurance-number",
            None,
            "Replaces the need for a passport or driving licence",
        );
    }

    // Point them toward the DevFlow community treasury for ongoing support
    plan.step(
        "Once banked, register with DevFlow Finance UK Treasury for grant access",
        "https://opencollective.com/snap-kitty-infrastructure-netw",
        None,
        "Access to UK grants, fiscal sponsorship, and community capital",
    )
    .first("Download Monzo now and apply — it takes 10 minutes and only requires your NI number.")
}

fn business_credit_plan(profile: &PersonProfile) -> ActionPlan {
    let mut plan = ActionPlan::new("Business Credit via Companies House", "4–8 weeks");

    plan = plan.step(
        "Register a limited company at Companies House",
        "https://www.gov.uk/limited-company-formation",
        Some(12), // £12 online registration fee
        "Creates a legal entity with a Companies House number — the foundation of UK business credit",
    );

    plan = plan.step(
        "Open a business bank account (Starling Business is free)",
        "https://www.starlingbank.com/business-account/",
        None,
        "Business account needed for Companies House credibility and HMRC",
    );

    plan = plan.step(
        "Register for Corporation Tax within 3 months of trading",
        "https://www.gov.uk/limited-company-formation/set-up-your-company-for-corporation-tax",
        None,
        "HMRC compliance — required for business credit applications",
    );

    if matches!(profile.employment, Employment::SelfEmployed) {
        plan = plan.step(
            "Register your existing self-employment with HMRC as a sole trader",
            "https://www.gov.uk/set-up-sole-trader",
            None,
            "Establishes trading history — strengthens business credit profile",
        );
    }

    plan.first("Register your limited company at Companies House — £12 online, done in 24 hours.")
}

fn grant_plan(profile: &PersonProfile) -> ActionPlan {
    ActionPlan::new("Grant Access via DevFlow Finance", "2–6 weeks")
        .step(
            "Apply for DevFlow Finance fiscal sponsorship",
            "https://opencollective.com/snap-kitty-infrastructure-netw",
            None,
            "DevFlow acts as your fiscal sponsor — you receive grants under their umbrella",
        )
        .step(
            "Search Grants4Individuals for personal grants matching your situation",
            "https://www.grants4individuals.org.uk",
            None,
            "UK grants for individuals — no business required",
        )
        .step(
            "Apply to the Turn2us Grant Search for immediate financial need",
            "https://www.turn2us.org.uk/get-support/find-a-grant",
            None,
            "Emergency grants for people in financial difficulty",
        )
        .first("Apply to Turn2us first — they have grants available within days for urgent need.")
}

fn savings_plan(profile: &PersonProfile) -> ActionPlan {
    let mut plan = ActionPlan::new("ISA — Tax-Free Savings", "1–2 weeks");

    plan = plan.step(
        "Open a Cash ISA — save up to £20,000/year with zero tax on interest",
        "https://www.moneysavingexpert.com/savings/cash-isas/",
        None,
        "£20,000/yr completely tax-free. Beats any standard savings account.",
    );

    if matches!(
        profile.employment,
        Employment::Employed | Employment::SelfEmployed
    ) {
        plan = plan.step(
            "Consider a Lifetime ISA if you are 18–39 — government adds 25% bonus",
            "https://www.gov.uk/lifetime-isa",
            None,
            "Government pays 25% on top of your savings up to £4,000/year",
        );
    }

    plan.first("Open a Cash ISA this week — MoneySavingExpert lists the best rates updated daily.")
}

fn tax_plan(profile: &PersonProfile) -> ActionPlan {
    let mut plan = ActionPlan::new("HMRC Making Tax Digital", "2–4 weeks");

    if matches!(profile.employment, Employment::SelfEmployed) {
        plan = plan.step(
            "Register as self-employed with HMRC if not already done",
            "https://www.gov.uk/set-up-sole-trader",
            None,
            "Required by law if earning over £1,000/year self-employed",
        );
    }

    plan = plan
        .step(
            "Sign up for HMRC Making Tax Digital for Income Tax",
            "https://www.gov.uk/guidance/sign-up-your-business-for-making-tax-digital-for-income-tax",
            None,
            "Quarterly digital reporting — replaces annual self-assessment",
        )
        .step(
            "Use free HMRC-approved software: QuickBooks Self-Employed (free trial) or FreeAgent",
            "https://www.gov.uk/guidance/find-software-thats-compatible-with-making-tax-digital-for-income-tax",
            None,
            "Automates tax calculations and submissions",
        );

    plan.first("Register as self-employed with HMRC first — the deadline is 5 October after your first trading year.")
}

fn emergency_plan(profile: &PersonProfile) -> ActionPlan {
    ActionPlan::new("Emergency Financial Support", "Same day to 48 hours")
        .step(
            "Call the Turn2us helpline for immediate grant assessment",
            "https://www.turn2us.org.uk | 0808 802 2000 (free)",
            None,
            "Emergency grants paid within 48 hours in many cases",
        )
        .step(
            "Apply to your local council for a Discretionary Housing Payment or Local Welfare Fund",
            "https://www.gov.uk/find-local-council",
            None,
            "Emergency cash, food vouchers, utility help — no repayment required",
        )
        .step(
            "Contact StepChange for free debt advice if under financial pressure",
            "https://www.stepchange.org | 0800 138 1111 (free)",
            None,
            "Free debt management plans, stops creditor pressure immediately",
        )
        .first("Call Turn2us now on 0808 802 2000 — it is free and they can assess emergency grants same day.")
}
