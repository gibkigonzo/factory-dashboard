//! The single place where requests to GitHub are made.

use super::TokenSource;
use super::allowlist::is_allowed_request;
use super::etag::EtagCache;
use chrono::{DateTime, Local, TimeZone};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::sync::Mutex;
use std::time::Duration;

pub const API_BASE: &str = "https://api.github.com";

#[derive(Debug, Deserialize)]
pub struct GithubRequest {
    pub method: String,
    pub path: String,
    #[serde(default)]
    pub query: Vec<(String, String)>,
    #[serde(default)]
    pub body: Option<Value>,
}

#[derive(Debug, Serialize)]
pub struct GithubResponse {
    pub status: u16,
    pub body: Value,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum ErrorKind {
    Blocked,
    NoToken,
    InvalidToken,
    RateLimited,
    Http,
    Network,
}

/// Error returned to the UI. Messages are fixed strings: nothing from the
/// transport layer (URLs, headers) is passed on, so the token cannot leak.
#[derive(Debug, Serialize)]
pub struct GithubError {
    pub kind: ErrorKind,
    pub message: String,
    pub status: Option<u16>,
}

impl GithubError {
    fn new(kind: ErrorKind, message: &str, status: Option<u16>) -> Self {
        Self {
            kind,
            message: message.to_string(),
            status,
        }
    }

    pub fn blocked() -> Self {
        Self::new(
            ErrorKind::Blocked,
            "Ta operacja jest zablokowana w aplikacji",
            None,
        )
    }

    pub fn no_token() -> Self {
        Self::new(ErrorKind::NoToken, "Brak tokenu GitHuba", None)
    }

    pub fn network() -> Self {
        Self::new(
            ErrorKind::Network,
            "Nie udało się połączyć z GitHubem",
            None,
        )
    }

    fn invalid_token() -> Self {
        Self::new(
            ErrorKind::InvalidToken,
            "Token GitHuba jest nieważny",
            Some(401),
        )
    }

    fn rate_limited(time: &str, status: u16) -> Self {
        Self {
            kind: ErrorKind::RateLimited,
            message: format!("Limit zapytań GitHuba, spróbuj o {time}"),
            status: Some(status),
        }
    }

    fn http(status: u16) -> Self {
        Self::new(ErrorKind::Http, "GitHub odpowiedział błędem", Some(status))
    }
}

/// Formats the reset time (unix seconds) as HH:MM in the given time zone.
pub fn format_reset<Tz: TimeZone>(reset: i64, tz: &Tz) -> Option<String>
where
    Tz::Offset: std::fmt::Display,
{
    let utc: DateTime<chrono::Utc> = DateTime::from_timestamp(reset, 0)?;
    Some(utc.with_timezone(tz).format("%H:%M").to_string())
}

fn cache_key(request: &GithubRequest) -> String {
    let mut key = request.path.clone();
    for (i, (name, value)) in request.query.iter().enumerate() {
        key.push(if i == 0 { '?' } else { '&' });
        key.push_str(name);
        key.push('=');
        key.push_str(value);
    }
    key
}

pub struct GithubClient {
    base_url: String,
    agent: ureq::Agent,
    cache: Mutex<EtagCache>,
}

impl GithubClient {
    pub fn new(base_url: &str) -> Self {
        let agent = ureq::AgentBuilder::new()
            .redirects(0)
            .timeout(Duration::from_secs(30))
            .build();
        Self {
            base_url: base_url.trim_end_matches('/').to_string(),
            agent,
            cache: Mutex::new(EtagCache::new()),
        }
    }

    /// Drops every cached response, e.g. when the token changes.
    pub fn clear_cache(&self) {
        if let Ok(mut cache) = self.cache.lock() {
            cache.clear();
        }
    }

    pub fn send(
        &self,
        tokens: &dyn TokenSource,
        request: GithubRequest,
    ) -> Result<GithubResponse, GithubError> {
        self.send_in(tokens, request, &Local)
    }

    /// Like `send`, with the time zone used for the rate limit message.
    pub fn send_in<Tz: TimeZone>(
        &self,
        tokens: &dyn TokenSource,
        request: GithubRequest,
        tz: &Tz,
    ) -> Result<GithubResponse, GithubError>
    where
        Tz::Offset: std::fmt::Display,
    {
        if !is_allowed_request(&request.method, &request.path, request.body.as_ref()) {
            return Err(GithubError::blocked());
        }
        let token = tokens.token().ok_or_else(GithubError::no_token)?;

        let url = format!("{}{}", self.base_url, request.path);
        let mut call = self
            .agent
            .request(&request.method, &url)
            .set("Authorization", &format!("Bearer {token}"))
            .set("Accept", "application/vnd.github+json")
            .set("User-Agent", "factory-dashboard");
        for (key, value) in &request.query {
            call = call.query(key, value);
        }
        let cache_key = (request.method == "GET").then(|| cache_key(&request));
        let cached = cache_key
            .as_ref()
            .and_then(|key| self.cache.lock().ok()?.get(key));
        if let Some((etag, _)) = &cached {
            call = call.set("If-None-Match", etag);
        }
        let result = match (request.method.as_str(), request.body) {
            ("POST", Some(body)) => call.send_json(body),
            _ => call.call(),
        };

        match result {
            Ok(response) => {
                let status = response.status();
                if status == 304 {
                    return match cached {
                        Some((_, body)) => Ok(GithubResponse { status: 200, body }),
                        None => Err(GithubError::http(304)),
                    };
                }
                let etag = response.header("etag").map(str::to_string);
                let text = response.into_string().map_err(|_| GithubError::network())?;
                let body: Value = serde_json::from_str(&text).unwrap_or(Value::Null);
                // The token may have changed while the request was in flight: then the
                // response belongs to the old token and must not enter the cache.
                let token_unchanged = tokens.token().as_deref() == Some(token.as_str());
                if let (Some(key), Some(etag), 200, true) =
                    (&cache_key, etag, status, token_unchanged)
                    && let Ok(mut cache) = self.cache.lock()
                {
                    cache.put(key, etag, body.clone());
                }
                Ok(GithubResponse { status, body })
            }
            Err(ureq::Error::Status(401, _)) => {
                // Only drop the session when the rejected token is still the current one:
                // after a logout and a new login the new token must stay.
                if tokens.token().as_deref() == Some(token.as_str()) {
                    tokens.invalidate(&token);
                    self.clear_cache();
                }
                Err(GithubError::invalid_token())
            }
            Err(ureq::Error::Status(status, response)) => {
                if status == 403 || status == 429 {
                    let exhausted = response.header("x-ratelimit-remaining") == Some("0");
                    let reset = response
                        .header("x-ratelimit-reset")
                        .and_then(|v| v.trim().parse::<i64>().ok())
                        .and_then(|v| format_reset(v, tz));
                    if let (true, Some(time)) = (exhausted, reset) {
                        return Err(GithubError::rate_limited(&time, status));
                    }
                }
                Err(GithubError::http(status))
            }
            Err(ureq::Error::Transport(_)) => Err(GithubError::network()),
        }
    }
}
