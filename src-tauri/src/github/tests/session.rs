use super::{
    ETAG_HEADERS, GithubClient, GithubError, GithubResponse, TOKEN, TestServer, TokenSource,
    request, utc_plus_one,
};
use crate::test_support::MemoryStore;
use std::sync::{Arc, Mutex};

type SignedIn = (
    Arc<GithubClient>,
    Arc<crate::auth::AuthService>,
    Arc<MemoryStore>,
);

fn signed_in_service(server: &TestServer) -> SignedIn {
    let client = Arc::new(GithubClient::new(&server.url));
    let store = Arc::new(MemoryStore::with_token(TOKEN));
    let auth = Arc::new(crate::auth::AuthService::new(
        &server.url,
        store.clone(),
        Arc::clone(&client),
    ));
    (client, auth, store)
}

fn get_with(
    client: &GithubClient,
    auth: &crate::auth::AuthService,
) -> Result<GithubResponse, GithubError> {
    client.send_in(auth, request("GET", "/user/repos"), &utc_plus_one())
}

#[test]
fn invalid_token_deletes_token_and_gives_session_expired() {
    let server = TestServer::start(401, &[], "{\"message\":\"Bad credentials\"}");
    let (client, auth, store) = signed_in_service(&server);
    let error = get_with(&client, &auth).unwrap_err();
    assert_eq!(
        serde_json::to_value(&error).unwrap()["kind"],
        "invalid_token"
    );
    assert_eq!(crate::auth::TokenStore::get(store.as_ref()).unwrap(), None);
    assert_eq!(auth.status().message, "Sesja wygasła. Zaloguj się ponownie");
}

#[test]
fn invalid_token_that_cannot_be_deleted_is_not_used_again() {
    let server = TestServer::start(401, &[], "{\"message\":\"Bad credentials\"}");
    let (client, auth, store) = signed_in_service(&server);
    store.fail_deletes();
    get_with(&client, &auth).unwrap_err();
    assert_eq!(auth.status().message, "Sesja wygasła. Zaloguj się ponownie");
    assert_eq!(TokenSource::token(auth.as_ref()), None);
}

/// Returns `first` on the first read (the request start) and `later` afterwards,
/// like a logout and a new login while the request is in flight.
struct SwappedToken {
    first: String,
    later: String,
    reads: Mutex<usize>,
    invalidated: Mutex<Vec<String>>,
}

impl SwappedToken {
    fn new() -> Self {
        Self {
            first: "gho_old_token".to_string(),
            later: "gho_new_token".to_string(),
            reads: Mutex::new(0),
            invalidated: Mutex::new(Vec::new()),
        }
    }
}

impl TokenSource for SwappedToken {
    fn token(&self) -> Option<String> {
        let mut reads = self.reads.lock().unwrap();
        *reads += 1;
        Some(
            if *reads == 1 {
                &self.first
            } else {
                &self.later
            }
            .clone(),
        )
    }

    fn invalidate(&self, rejected: &str) {
        self.invalidated.lock().unwrap().push(rejected.to_string());
    }
}

#[test]
fn late_401_for_old_token_does_not_invalidate_new_token() {
    let server = TestServer::start(401, &[], "{\"message\":\"Bad credentials\"}");
    let tokens = SwappedToken::new();
    let client = GithubClient::new(&server.url);
    let error = client
        .send_in(&tokens, request("GET", "/user/repos"), &utc_plus_one())
        .unwrap_err();
    assert_eq!(
        serde_json::to_value(&error).unwrap()["kind"],
        "invalid_token"
    );
    assert!(tokens.invalidated.lock().unwrap().is_empty());
}

#[test]
fn late_response_for_old_token_is_not_cached() {
    let server = TestServer::start(200, ETAG_HEADERS, "{\"n\":1}");
    let tokens = SwappedToken::new();
    let client = GithubClient::new(&server.url);
    client
        .send_in(&tokens, request("GET", "/user/repos"), &utc_plus_one())
        .unwrap();
    client
        .send_in(&tokens, request("GET", "/user/repos"), &utc_plus_one())
        .unwrap();
    assert_eq!(server.recorded()[1].if_none_match, None);
}

#[test]
fn logout_clears_etag_cache() {
    let server = TestServer::start(200, ETAG_HEADERS, "{\"n\":1}");
    let (client, auth, store) = signed_in_service(&server);
    get_with(&client, &auth).unwrap();
    auth.logout();
    // Put the token back straight into the store: `sign_in` would clear the cache too.
    crate::auth::TokenStore::set(store.as_ref(), TOKEN).unwrap();
    get_with(&client, &auth).unwrap();
    assert_eq!(server.recorded()[1].if_none_match, None);
}

#[test]
fn new_token_does_not_reuse_cached_response() {
    let server = TestServer::start(200, ETAG_HEADERS, "{\"n\":1}");
    let (client, auth, _) = signed_in_service(&server);
    get_with(&client, &auth).unwrap();
    auth.sign_in("gho_another_token");
    get_with(&client, &auth).unwrap();
    let recorded = server.recorded();
    assert_eq!(recorded[1].if_none_match, None);
    assert_eq!(
        recorded[1].authorization.as_deref(),
        Some("Bearer gho_another_token")
    );
}
