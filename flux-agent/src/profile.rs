use serde::{Deserialize, Serialize};

/// The situation of a person seeking financial access.
/// Every field is optional — Flux works with whatever the person knows.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PersonProfile {
    pub name:              String,
    pub postcode:          Option<String>,
    pub has_ni_number:     bool,   // National Insurance — primary UK identifier
    pub has_uk_address:    bool,
    pub has_bank_account:  bool,
    pub employment:        Employment,
    pub monthly_income_gbp: Option<u32>,
    pub goal:              FinancialGoal,
    pub context:           Option<String>, // free text — their words
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Employment {
    Employed,
    SelfEmployed,
    Unemployed,
    Student,
    Carer,
    Unknown,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum FinancialGoal {
    OpenBankAccount,
    BuildBusinessCredit,
    AccessGrant,
    StartSaving,
    RegisterCompany,
    TaxCompliance,
    EmergencyFund,
    Unknown,
}

impl PersonProfile {
    /// True if the person is currently unbanked.
    pub fn is_unbanked(&self) -> bool {
        !self.has_bank_account
    }

    /// True if the person has the minimum UK identity anchor.
    pub fn has_identity_anchor(&self) -> bool {
        self.has_ni_number && self.has_uk_address
    }
}
