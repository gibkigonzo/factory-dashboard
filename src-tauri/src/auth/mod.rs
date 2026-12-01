//! Login to GitHub with the device flow. The token goes to the system keychain
//! and never to JavaScript: the UI only gets the code to type and a status.

mod device_flow;
mod keychain;

pub use device_flow::GITHUB_BASE;
#[cfg(test)]
pub use keychain::StoreError;
pub use keychain::{KeyringStore, TokenStore, init_native_store};

use crate::github::{GithubClient, TokenSource};
use device_flow::{DeviceCode, FlowError, PollOutcome};
use serde::Serialize;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

#[cfg(test)]
mod tests;

const SLOW_DOWN_STEP: u64 = 5;
const SLICE: Duration = Duration::from_millis(50);

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum StatusKind {
    SignedOut,
    SignedIn,
    Expired,
    Denied,
    Offline,
    SessionExpired,
    Failed,
}

/// Status for the UI: a fixed kind and message, never the token.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct AuthStatus {
    pub kind: StatusKind,
    pub message: String,
}

impl AuthStatus {
    fn new(kind: StatusKind, message: &str) -> Self {
        Self {
            kind,
            message: message.to_string(),
        }
    }

    fn signed_out() -> Self {
        Self::new(StatusKind::SignedOut, "Niezalogowany")
    }

    fn signed_in() -> Self {
        Self::new(StatusKind::SignedIn, "Zalogowany")
    }

    fn expired() -> Self {
        Self::new(StatusKind::Expired, "Kod wygasł")
    }

    fn denied() -> Self {
        Self::new(StatusKind::Denied, "Logowanie anulowane")
    }

    fn offline() -> Self {
        Self::new(StatusKind::Offline, "Brak połączenia z GitHubem")
    }

    fn session_expired() -> Self {
        Self::new(
            StatusKind::SessionExpired,
            "Sesja wygasła. Zaloguj się ponownie",
        )
    }

    fn failed() -> Self {
        Self::new(StatusKind::Failed, "Logowanie nie powiodło się")
    }
}

/// What the UI gets when the login starts. The device code stays native-side.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct LoginCode {
    pub user_code: String,
    pub verification_uri: String,
    pub expires_in: u64,
}

struct Pending {
    device_code: String,
    interval: u64,
    deadline: Instant,
    generation: u64,
}

pub struct AuthService {
    base: String,
    store: Arc<dyn TokenStore>,
    client: Arc<GithubClient>,
    pending: Mutex<Option<Pending>>,
    generation: AtomicU64,
    session_expired: AtomicBool,
}

impl AuthService {
    pub fn new(base: &str, store: Arc<dyn TokenStore>, client: Arc<GithubClient>) -> Self {
        Self {
            base: base.to_string(),
            store,
            client,
            pending: Mutex::new(None),
            generation: AtomicU64::new(0),
            session_expired: AtomicBool::new(false),
        }
    }

    /// Starts a login; a login that is still being awaited is cancelled.
    pub fn start(&self) -> Result<LoginCode, AuthStatus> {
        let generation = self.generation.fetch_add(1, Ordering::SeqCst) + 1;
        let DeviceCode {
            device_code,
            user_code,
            verification_uri,
            expires_in,
            interval,
        } = device_flow::request_code(&self.base).map_err(|error| match error {
            FlowError::Offline => AuthStatus::offline(),
            FlowError::Failed => AuthStatus::failed(),
        })?;
        if let Ok(mut pending) = self.pending.lock() {
            *pending = Some(Pending {
                device_code,
                interval,
                deadline: Instant::now() + Duration::from_secs(expires_in),
                generation,
            });
        }
        Ok(LoginCode {
            user_code,
            verification_uri,
            expires_in,
        })
    }

    /// Blocks until the user confirms, denies, the code expires or the login is cancelled.
    pub fn wait(&self) -> AuthStatus {
        let pending = self.pending.lock().ok().and_then(|mut p| p.take());
        let Some(Pending {
            device_code,
            mut interval,
            deadline,
            generation,
        }) = pending
        else {
            return self.status();
        };
        loop {
            if self.cancelled(generation) {
                return self.status();
            }
            if Instant::now() >= deadline {
                return AuthStatus::expired();
            }
            match device_flow::poll(&self.base, &device_code) {
                Ok(PollOutcome::Token(token)) => {
                    return if self.cancelled(generation) {
                        self.status()
                    } else {
                        self.sign_in(&token)
                    };
                }
                Ok(PollOutcome::Pending) => {}
                Ok(PollOutcome::SlowDown) => interval += SLOW_DOWN_STEP,
                Ok(PollOutcome::Expired) => return AuthStatus::expired(),
                Ok(PollOutcome::Denied) => return AuthStatus::denied(),
                Err(FlowError::Offline) => return AuthStatus::offline(),
                Err(FlowError::Failed) => return AuthStatus::failed(),
            }
            let until = Instant::now() + Duration::from_secs(interval);
            while Instant::now() < until && !self.cancelled(generation) {
                std::thread::sleep(SLICE.min(until.saturating_duration_since(Instant::now())));
            }
        }
    }

    pub fn cancel(&self) -> AuthStatus {
        self.generation.fetch_add(1, Ordering::SeqCst);
        if let Ok(mut pending) = self.pending.lock() {
            *pending = None;
        }
        self.status()
    }

    pub fn logout(&self) -> AuthStatus {
        self.cancel();
        self.client.clear_cache();
        if self.store.delete().is_err() {
            // The token may still be in the keychain: do not claim a logout.
            return AuthStatus::failed();
        }
        self.session_expired.store(false, Ordering::SeqCst);
        AuthStatus::signed_out()
    }

    pub fn status(&self) -> AuthStatus {
        if self.session_expired.load(Ordering::SeqCst) {
            // A rejected token counts as gone even when the keychain would not delete it.
            AuthStatus::session_expired()
        } else if matches!(self.store.get(), Ok(Some(_))) {
            AuthStatus::signed_in()
        } else {
            AuthStatus::signed_out()
        }
    }

    fn cancelled(&self, generation: u64) -> bool {
        self.generation.load(Ordering::SeqCst) != generation
    }

    pub(crate) fn sign_in(&self, token: &str) -> AuthStatus {
        if self.store.set(token).is_err() {
            return AuthStatus::failed();
        }
        self.client.clear_cache();
        self.session_expired.store(false, Ordering::SeqCst);
        AuthStatus::signed_in()
    }
}

impl TokenSource for AuthService {
    fn token(&self) -> Option<String> {
        if self.session_expired.load(Ordering::SeqCst) {
            return None;
        }
        self.store.get().ok().flatten()
    }

    fn invalidate(&self, rejected: &str) {
        if let Ok(Some(current)) = self.store.get()
            && current != rejected
        {
            return;
        }
        // Mark the session first: if the keychain cannot delete the rejected token,
        // it is still never used again and the UI asks for a new login.
        self.session_expired.store(true, Ordering::SeqCst);
        let _ = self.store.delete();
        self.client.clear_cache();
    }
}

#[tauri::command]
pub async fn auth_start(
    service: tauri::State<'_, Arc<AuthService>>,
) -> Result<LoginCode, AuthStatus> {
    let service = Arc::clone(&service);
    tauri::async_runtime::spawn_blocking(move || service.start())
        .await
        .map_err(|_| AuthStatus::failed())?
}

#[tauri::command]
pub async fn auth_wait(service: tauri::State<'_, Arc<AuthService>>) -> Result<AuthStatus, ()> {
    let service = Arc::clone(&service);
    tauri::async_runtime::spawn_blocking(move || service.wait())
        .await
        .map_err(|_| ())
}

#[tauri::command]
pub fn auth_cancel(service: tauri::State<'_, Arc<AuthService>>) -> AuthStatus {
    service.cancel()
}

#[tauri::command]
pub fn auth_status(service: tauri::State<'_, Arc<AuthService>>) -> AuthStatus {
    service.status()
}

#[tauri::command]
pub fn auth_logout(service: tauri::State<'_, Arc<AuthService>>) -> AuthStatus {
    service.logout()
}
