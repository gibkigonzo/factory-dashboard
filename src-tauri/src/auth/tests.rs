use super::{AuthService, AuthStatus, StatusKind, TokenStore};
use crate::github::{GithubClient, TokenSource};
use crate::test_support::MemoryStore;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpListener;
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

const TOKEN: &str = "gho_secret_token_value";
const DEVICE_CODE: &str = "dev_code_123";

struct TestServer {
    url: String,
    requests: Arc<Mutex<Vec<(String, String)>>>,
}

impl TestServer {
    /// Answers `/login/device/code` with `code_body`, and the access token
    /// requests with `poll_bodies` in order (the last one repeats).
    fn start(code_body: String, poll_bodies: Vec<String>) -> Self {
        Self::start_slow(code_body, poll_bodies, Duration::ZERO)
    }

    /// Like `start`, but every access token answer waits `poll_delay` first.
    fn start_slow(code_body: String, poll_bodies: Vec<String>, poll_delay: Duration) -> Self {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        let requests = Arc::new(Mutex::new(Vec::new()));
        let log = Arc::clone(&requests);
        thread::spawn(move || {
            let mut polled = 0usize;
            for stream in listener.incoming() {
                let Ok(mut stream) = stream else { continue };
                let mut reader = BufReader::new(stream.try_clone().unwrap());
                let mut line = String::new();
                if reader.read_line(&mut line).unwrap_or(0) == 0 {
                    continue;
                }
                let path = line.split_whitespace().nth(1).unwrap_or("").to_string();
                let mut length = 0usize;
                loop {
                    let mut header = String::new();
                    reader.read_line(&mut header).unwrap();
                    let header = header.trim_end();
                    if header.is_empty() {
                        break;
                    }
                    if let Some((name, value)) = header.split_once(':')
                        && name.eq_ignore_ascii_case("content-length")
                    {
                        length = value.trim().parse().unwrap_or(0);
                    }
                }
                let mut payload = vec![0u8; length];
                reader.read_exact(&mut payload).unwrap();
                log.lock()
                    .unwrap()
                    .push((path.clone(), String::from_utf8_lossy(&payload).to_string()));
                let body = if path.ends_with("/login/device/code") {
                    code_body.clone()
                } else {
                    thread::sleep(poll_delay);
                    let body = poll_bodies[polled.min(poll_bodies.len() - 1)].clone();
                    polled += 1;
                    body
                };
                let response = format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{body}",
                    body.len()
                );
                let _ = stream.write_all(response.as_bytes());
            }
        });
        Self { url, requests }
    }

    fn recorded(&self) -> Vec<(String, String)> {
        self.requests.lock().unwrap().clone()
    }
}

fn code_body(expires_in: u64) -> String {
    format!(
        r#"{{"device_code":"{DEVICE_CODE}","user_code":"WDJB-MJHT","verification_uri":"https://github.com/login/device","expires_in":{expires_in},"interval":0}}"#
    )
}

fn token_body() -> String {
    format!(r#"{{"access_token":"{TOKEN}","token_type":"bearer"}}"#)
}

fn error_body(error: &str) -> String {
    format!(r#"{{"error":"{error}"}}"#)
}

fn service(url: &str) -> (AuthService, Arc<MemoryStore>) {
    let store = Arc::new(MemoryStore::default());
    let client = Arc::new(GithubClient::new(url));
    (AuthService::new(url, store.clone(), client), store)
}

fn kind(status: &AuthStatus) -> StatusKind {
    status.kind
}

#[test]
fn start_returns_user_code_and_verification_uri_without_token() {
    let server = TestServer::start(code_body(900), vec![token_body()]);
    let (auth, _) = service(&server.url);
    let code = auth.start().unwrap();
    assert_eq!(code.user_code, "WDJB-MJHT");
    assert_eq!(code.verification_uri, "https://github.com/login/device");
    assert_eq!(code.expires_in, 900);
    let json = serde_json::to_string(&code).unwrap();
    assert!(!json.contains(TOKEN));
    assert!(!json.contains(DEVICE_CODE));
}

#[test]
fn confirmed_login_stores_token_and_status_has_no_token() {
    let server = TestServer::start(
        code_body(900),
        vec![error_body("authorization_pending"), token_body()],
    );
    let (auth, store) = service(&server.url);
    auth.start().unwrap();
    let status = auth.wait();
    assert_eq!(kind(&status), StatusKind::SignedIn);
    assert_eq!(store.get().unwrap().as_deref(), Some(TOKEN));
    assert_eq!(auth.token().as_deref(), Some(TOKEN));
    assert!(!serde_json::to_string(&status).unwrap().contains(TOKEN));
    assert!(
        !serde_json::to_string(&auth.status())
            .unwrap()
            .contains(TOKEN)
    );
}

#[test]
fn expired_code_gives_kod_wygasl() {
    let server = TestServer::start(code_body(900), vec![error_body("expired_token")]);
    let (auth, store) = service(&server.url);
    auth.start().unwrap();
    let status = auth.wait();
    assert_eq!(kind(&status), StatusKind::Expired);
    assert_eq!(status.message, "Kod wygasł");
    assert_eq!(store.get().unwrap(), None);
}

#[test]
fn deadline_after_expires_in_gives_kod_wygasl() {
    let server = TestServer::start(code_body(0), vec![error_body("authorization_pending")]);
    let (auth, _) = service(&server.url);
    auth.start().unwrap();
    let status = auth.wait();
    assert_eq!(status.message, "Kod wygasł");
}

#[test]
fn access_denied_gives_logowanie_anulowane() {
    let server = TestServer::start(code_body(900), vec![error_body("access_denied")]);
    let (auth, store) = service(&server.url);
    auth.start().unwrap();
    let status = auth.wait();
    assert_eq!(kind(&status), StatusKind::Denied);
    assert_eq!(status.message, "Logowanie anulowane");
    assert_eq!(store.get().unwrap(), None);
}

#[test]
fn transport_error_gives_brak_polaczenia() {
    let closed = {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        format!("http://{}", listener.local_addr().unwrap())
    };
    let (auth, _) = service(&closed);
    let status = auth.start().unwrap_err();
    assert_eq!(kind(&status), StatusKind::Offline);
    assert_eq!(status.message, "Brak połączenia z GitHubem");

    let server = TestServer::start(code_body(900), vec![token_body()]);
    let (auth, _) = service(&server.url);
    auth.start().unwrap();
    // The code request worked; the poll goes to a closed port.
    let (offline, _) = service(&closed);
    *offline.pending.lock().unwrap() = auth.pending.lock().unwrap().take();
    offline
        .generation
        .store(1, std::sync::atomic::Ordering::SeqCst);
    assert_eq!(offline.wait().message, "Brak połączenia z GitHubem");
}

#[test]
fn cancel_stops_waiting_and_gives_signed_out() {
    let server = TestServer::start(code_body(900), vec![error_body("authorization_pending")]);
    let (auth, store) = service(&server.url);
    let auth = Arc::new(auth);
    auth.start().unwrap();
    let waiting = {
        let auth = Arc::clone(&auth);
        thread::spawn(move || auth.wait())
    };
    thread::sleep(Duration::from_millis(100));
    let status = auth.cancel();
    assert_eq!(kind(&status), StatusKind::SignedOut);
    let waited = waiting.join().unwrap();
    assert_eq!(kind(&waited), StatusKind::SignedOut);
    assert_eq!(store.get().unwrap(), None);
}

#[test]
fn logout_deletes_token_and_gives_signed_out() {
    let server = TestServer::start(code_body(900), vec![token_body()]);
    let (auth, store) = service(&server.url);
    auth.start().unwrap();
    assert_eq!(kind(&auth.wait()), StatusKind::SignedIn);
    let status = auth.logout();
    assert_eq!(kind(&status), StatusKind::SignedOut);
    assert_eq!(store.get().unwrap(), None);
    assert_eq!(kind(&auth.status()), StatusKind::SignedOut);
}

#[test]
fn device_requests_send_only_client_id() {
    let server = TestServer::start(code_body(900), vec![token_body()]);
    let (auth, _) = service(&server.url);
    auth.start().unwrap();
    auth.wait();
    let recorded = server.recorded();
    assert_eq!(recorded.len(), 2);
    assert_eq!(recorded[0].0, "/login/device/code");
    assert_eq!(recorded[0].1, "client_id=Iv23lir1GQ9F83qqTbE7");
    assert_eq!(recorded[1].0, "/login/oauth/access_token");
    assert!(recorded[1].1.contains("client_id=Iv23lir1GQ9F83qqTbE7"));
    assert!(
        recorded[1]
            .1
            .contains(&format!("device_code={DEVICE_CODE}"))
    );
    assert!(!recorded[1].1.contains("secret"));
}

#[test]
fn sources_have_no_client_secret() {
    for source in [
        include_str!("mod.rs"),
        include_str!("device_flow.rs"),
        include_str!("keychain.rs"),
    ] {
        assert!(!source.contains("client_secret"));
    }
}

#[test]
fn logout_with_failing_keychain_does_not_claim_signed_out() {
    let server = TestServer::start(code_body(900), vec![token_body()]);
    let (auth, store) = service(&server.url);
    auth.start().unwrap();
    assert_eq!(kind(&auth.wait()), StatusKind::SignedIn);
    store.fail_deletes();
    assert_eq!(kind(&auth.logout()), StatusKind::Failed);
    assert_eq!(kind(&auth.status()), StatusKind::SignedIn);
}

#[test]
fn slow_down_increases_the_interval() {
    let server = TestServer::start(code_body(900), vec![error_body("slow_down"), token_body()]);
    let (auth, _) = service(&server.url);
    auth.start().unwrap();
    let started = Instant::now();
    assert_eq!(kind(&auth.wait()), StatusKind::SignedIn);
    assert!(started.elapsed() >= Duration::from_secs(super::SLOW_DOWN_STEP));
}

#[test]
fn missing_interval_defaults_to_five_seconds() {
    let body = format!(
        r#"{{"device_code":"{DEVICE_CODE}","user_code":"WDJB-MJHT","verification_uri":"https://github.com/login/device","expires_in":900}}"#
    );
    let server = TestServer::start(body, vec![error_body("authorization_pending")]);
    let (auth, _) = service(&server.url);
    auth.start().unwrap();
    assert_eq!(auth.pending.lock().unwrap().as_ref().unwrap().interval, 5);
}

#[test]
fn token_arriving_after_cancel_is_not_stored() {
    let server = TestServer::start_slow(
        code_body(900),
        vec![token_body()],
        Duration::from_millis(300),
    );
    let (auth, store) = service(&server.url);
    let auth = Arc::new(auth);
    auth.start().unwrap();
    let waiting = {
        let auth = Arc::clone(&auth);
        thread::spawn(move || auth.wait())
    };
    thread::sleep(Duration::from_millis(100));
    auth.cancel();
    let waited = waiting.join().unwrap();
    assert_eq!(kind(&waited), StatusKind::SignedOut);
    assert_eq!(store.get().unwrap(), None);
}

#[test]
fn login_after_session_expired_clears_the_expired_state() {
    let server = TestServer::start(code_body(900), vec![token_body()]);
    let (auth, store) = service(&server.url);
    store.set("gho_old_token").unwrap();
    auth.invalidate("gho_old_token");
    assert_eq!(kind(&auth.status()), StatusKind::SessionExpired);
    assert_eq!(auth.token(), None);
    auth.start().unwrap();
    let status = auth.wait();
    assert_eq!(kind(&status), StatusKind::SignedIn);
    assert_eq!(kind(&auth.status()), StatusKind::SignedIn);
    assert_eq!(auth.token().as_deref(), Some(TOKEN));
}
