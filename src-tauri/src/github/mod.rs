//! Command for GitHub API requests: allowlist of endpoints and methods, token kept native-side.

mod allowlist;
mod client;
mod etag;

pub use client::{API_BASE, GithubClient, GithubError, GithubRequest, GithubResponse};

use std::sync::Arc;

#[cfg(test)]
mod tests;

/// Where the token comes from. The token never leaves the native side.
pub trait TokenSource: Send + Sync {
    fn token(&self) -> Option<String>;

    /// Called when GitHub rejects `rejected` (401): the source drops it, unless
    /// it has already been replaced by another token.
    fn invalidate(&self, _rejected: &str) {}
}

pub struct GithubState {
    client: Arc<GithubClient>,
    tokens: Arc<dyn TokenSource>,
}

impl GithubState {
    pub fn new(client: Arc<GithubClient>, tokens: Arc<dyn TokenSource>) -> Self {
        Self { client, tokens }
    }
}

#[tauri::command]
pub async fn github_request(
    state: tauri::State<'_, GithubState>,
    request: GithubRequest,
) -> Result<GithubResponse, GithubError> {
    let client = Arc::clone(&state.client);
    let tokens = Arc::clone(&state.tokens);
    tauri::async_runtime::spawn_blocking(move || client.send(tokens.as_ref(), request))
        .await
        .map_err(|_| GithubError::network())?
}
