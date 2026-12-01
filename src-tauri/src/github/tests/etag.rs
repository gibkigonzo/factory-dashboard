use super::{
    ETAG_HEADERS, GithubClient, GithubError, GithubResponse, TestServer, request, utc_plus_one,
    with_token,
};
use serde_json::json;

fn etag_sequence() -> TestServer {
    TestServer::start_sequence(vec![
        (200, ETAG_HEADERS, "{\"n\":1}"),
        (304, ETAG_HEADERS, ""),
    ])
}

fn get_repos(client: &GithubClient) -> Result<GithubResponse, GithubError> {
    client.send_in(
        &with_token(),
        request("GET", "/user/repos"),
        &utc_plus_one(),
    )
}

#[test]
fn second_get_sends_if_none_match_from_first_etag() {
    let server = etag_sequence();
    let client = GithubClient::new(&server.url);
    get_repos(&client).unwrap();
    get_repos(&client).unwrap();
    let recorded = server.recorded();
    assert_eq!(recorded[0].if_none_match, None);
    assert_eq!(recorded[1].if_none_match.as_deref(), Some("\"v1\""));
}

#[test]
fn not_modified_returns_cached_body() {
    let server = etag_sequence();
    let client = GithubClient::new(&server.url);
    let first = get_repos(&client).unwrap();
    let second = get_repos(&client).unwrap();
    assert_eq!(second.status, 200);
    assert_eq!(second.body, first.body);
    assert_eq!(second.body, json!({ "n": 1 }));
}

#[test]
fn write_requests_bypass_etag_cache() {
    let writes = [
        "/repos/o/r/issues/7/comments",
        "/repos/o/r/issues/7/reactions",
        "/repos/o/r/issues/7/labels",
        "/repos/o/r/issues",
        "/repos/o/r/actions/workflows/factory.yml/dispatches",
    ];
    for path in writes {
        let server = TestServer::start(200, ETAG_HEADERS, "{\"n\":1}");
        let client = GithubClient::new(&server.url);
        for _ in 0..2 {
            client
                .send_in(&with_token(), request("POST", path), &utc_plus_one())
                .unwrap();
        }
        let recorded = server.recorded();
        assert_eq!(recorded.len(), 2, "{path}");
        assert!(recorded.iter().all(|r| r.if_none_match.is_none()), "{path}");
    }
}

#[test]
fn new_client_sends_first_get_without_if_none_match() {
    let server = etag_sequence();
    get_repos(&GithubClient::new(&server.url)).unwrap();
    // A new client is a restarted app: its cache is empty.
    let _ = get_repos(&GithubClient::new(&server.url));
    assert_eq!(server.recorded()[1].if_none_match, None);
}

#[test]
fn same_path_with_different_query_has_separate_cache_entry() {
    let server = TestServer::start_sequence(vec![
        (200, ETAG_HEADERS, "{\"page\":1}"),
        (200, ETAG_HEADERS, "{\"page\":2}"),
        (304, ETAG_HEADERS, ""),
    ]);
    let client = GithubClient::new(&server.url);
    let with_page = |page: &str| {
        let mut req = request("GET", "/repos/o/r/issues");
        req.query = vec![("page".to_string(), page.to_string())];
        client.send_in(&with_token(), req, &utc_plus_one())
    };
    assert_eq!(with_page("1").unwrap().body, json!({ "page": 1 }));
    // A different page must not reuse the first page's ETag.
    assert_eq!(with_page("2").unwrap().body, json!({ "page": 2 }));
    assert_eq!(server.recorded()[1].if_none_match, None);
    // Repeating the first page revalidates against its own entry.
    assert_eq!(with_page("1").unwrap().body, json!({ "page": 1 }));
    assert_eq!(
        server.recorded()[2].if_none_match.as_deref(),
        Some("\"v1\"")
    );
}

#[test]
fn not_modified_without_cache_entry_is_http_error() {
    let server = TestServer::start(304, ETAG_HEADERS, "");
    let error = get_repos(&GithubClient::new(&server.url)).unwrap_err();
    let value = serde_json::to_value(&error).unwrap();
    assert_eq!(value["kind"], "http");
    assert_eq!(value["status"], 304);
}

#[test]
fn etag_cache_evicts_oldest_over_limit() {
    let mut cache = super::super::etag::EtagCache::with_limit(2);
    cache.put("a", "1".to_string(), json!(1));
    cache.put("b", "2".to_string(), json!(2));
    cache.put("c", "3".to_string(), json!(3));
    assert!(cache.get("a").is_none());
    assert!(cache.get("b").is_some());
    assert!(cache.get("c").is_some());
}
