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
    #[serde(default)]
    pub interval: u64,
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

pub fn request_code(base: &str) -> Result<DeviceCode, FlowError> {
    let url = format!("{}/login/device/code", base.trim_end_matches('/'));
    let response = agent()
        .post(&url)
        .set("Accept", "application/json")
        .set("User-Agent", "factory-dashboard")
        .send_form(&[("client_id", CLIENT_ID)])
        .map_err(map_error)?;
    response.into_json().map_err(|_| FlowError::Failed)
}

pub fn poll(base: &str, device_code: &str) -> Result<PollOutcome, FlowError> {
    let url = format!("{}/login/oauth/access_token", base.trim_end_matches('/'));
    let response = agent()
        .post(&url)
        .set("Accept", "application/json")
        .set("User-Agent", "factory-dashboard")
        .send_form(&[
            ("client_id", CLIENT_ID),
            ("device_code", device_code),
            ("grant_type", GRANT_TYPE),
        ])
        .map_err(map_error)?;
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
