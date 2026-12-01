//! GitHub device flow: requests to `{base}/login/device/code` and
//! `{base}/login/oauth/access_token`. Only the public Client ID is sent.

use serde::Deserialize;
use std::time::Duration;

/// Client ID of the GitHub App. Not a secret in the device flow.
pub const CLIENT_ID: &str = "Iv23lir1GQ9F83qqTbE7";
pub const GITHUB_BASE: &str = "https://github.com";

const GRANT_TYPE: &str = "urn:ietf:params:oauth:grant-type:device_code";

#[derive(Debug, Clone, Deserialize)]
pub struct DeviceCode {
    pub device_code: String,
    pub user_code: String,
    pub verification_uri: String,
    pub expires_in: u64,
    /// Seconds between polls; GitHub documents 5 as the default.
    #[serde(default = "default_interval")]
    pub interval: u64,
}

fn default_interval() -> u64 {
    5
}

#[derive(Debug, PartialEq, Eq)]
pub enum FlowError {
    Offline,
    Failed,
}

#[derive(Debug, PartialEq, Eq)]
pub enum PollOutcome {
    Token(String),
    Pending,
    SlowDown,
    Expired,
    Denied,
}

#[derive(Debug, Deserialize)]
struct PollResponse {
    access_token: Option<String>,
    error: Option<String>,
}

fn agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .redirects(0)
        .timeout(Duration::from_secs(30))
        .build()
}

fn post_form(base: &str, path: &str, form: &[(&str, &str)]) -> Result<ureq::Response, FlowError> {
    let url = format!("{}{path}", base.trim_end_matches('/'));
    agent()
        .post(&url)
        .set("Accept", "application/json")
        .set("User-Agent", "factory-dashboard")
        .send_form(form)
        .map_err(map_error)
}

pub fn request_code(base: &str) -> Result<DeviceCode, FlowError> {
    let response = post_form(base, "/login/device/code", &[("client_id", CLIENT_ID)])?;
    response.into_json().map_err(|_| FlowError::Failed)
}

pub fn poll(base: &str, device_code: &str) -> Result<PollOutcome, FlowError> {
    let response = post_form(
        base,
        "/login/oauth/access_token",
        &[
            ("client_id", CLIENT_ID),
            ("device_code", device_code),
            ("grant_type", GRANT_TYPE),
        ],
    )?;
    let body: PollResponse = response.into_json().map_err(|_| FlowError::Failed)?;
    if let Some(token) = body.access_token {
        return Ok(PollOutcome::Token(token));
    }
    match body.error.as_deref() {
        Some("authorization_pending") => Ok(PollOutcome::Pending),
        Some("slow_down") => Ok(PollOutcome::SlowDown),
        Some("expired_token") => Ok(PollOutcome::Expired),
        Some("access_denied") => Ok(PollOutcome::Denied),
        _ => Err(FlowError::Failed),
    }
}

fn map_error(error: ureq::Error) -> FlowError {
    match error {
        ureq::Error::Transport(_) => FlowError::Offline,
        ureq::Error::Status(..) => FlowError::Failed,
    }
}
