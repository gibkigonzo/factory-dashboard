use super::{
    GithubClient, MemoryToken, TOKEN, TestServer, request, send, utc_plus_one, with_token,
};
use std::net::TcpListener;

const TOKEN_BODY: &str = r#"{"message":"ghp_secret_token_value"}"#;

#[test]
fn post_body_and_query_reach_server() {
    let server = TestServer::start(200, &[], "{}");
    let mut post = request("POST", "/repos/o/r/issues");
    post.query = vec![("a".to_string(), "1".to_string())];
    send(&server, post).unwrap();
    let mut get = request("GET", "/repos/o/r/issues");
    get.query = vec![
        ("state".to_string(), "open".to_string()),
        ("page".to_string(), "2".to_string()),
    ];
    send(&server, get).unwrap();
    let recorded = server.recorded();
    assert_eq!(recorded[0].path, "/repos/o/r/issues?a=1");
    assert_eq!(recorded[0].body, r#"{"x":1}"#);
    assert_eq!(recorded[1].path, "/repos/o/r/issues?state=open&page=2");
    assert_eq!(recorded[1].body, "");
}

#[test]
fn redirects_are_not_followed() {
    let target = TestServer::start(200, &[], "{}");
    let location: &'static str = Box::leak(format!("{}/steal", target.url).into_boxed_str());
    let headers: &'static [(&'static str, &'static str)] =
        Box::leak(vec![("Location", location)].into_boxed_slice());
    let server = TestServer::start(302, headers, "");
    let result = send(&server, request("GET", "/user/repos"));
    if let Ok(response) = result {
        assert_eq!(response.status, 302);
    }
    assert_eq!(server.recorded().len(), 1);
    assert_eq!(target.recorded().len(), 0);
}

#[test]
fn unauthorized_maps_to_invalid_token() {
    let server = TestServer::start(401, &[], "{\"message\":\"Bad credentials\"}");
    let error = send(&server, request("GET", "/user/repos")).unwrap_err();
    assert_eq!(
        serde_json::to_value(&error).unwrap()["kind"],
        "invalid_token"
    );
    assert_eq!(server.recorded().len(), 1);
}

#[test]
fn rate_limit_reports_reset_time_without_retry() {
    let server = TestServer::start(
        403,
        &[
            ("x-ratelimit-remaining", "0"),
            ("x-ratelimit-reset", "1700000000"),
        ],
        "{}",
    );
    let error = send(&server, request("GET", "/user/repos")).unwrap_err();
    // 1700000000 is 22:13 UTC, 23:13 in the test time zone.
    assert_eq!(error.message, "Limit zapytań GitHuba, spróbuj o 23:13");
    assert_eq!(
        serde_json::to_value(&error).unwrap()["kind"],
        "rate_limited"
    );
    assert_eq!(server.recorded().len(), 1);
}

#[test]
fn rate_limit_429_same_message() {
    let server = TestServer::start(
        429,
        &[
            ("x-ratelimit-remaining", "0"),
            ("x-ratelimit-reset", "1700000000"),
        ],
        "{}",
    );
    let error = send(&server, request("POST", "/repos/o/r/issues")).unwrap_err();
    assert_eq!(error.message, "Limit zapytań GitHuba, spróbuj o 23:13");
    assert_eq!(server.recorded().len(), 1);
}

#[test]
fn forbidden_without_rate_limit_headers_is_plain_http_error() {
    let server = TestServer::start(403, &[], "{}");
    let error = send(&server, request("GET", "/user/repos")).unwrap_err();
    assert_eq!(serde_json::to_value(&error).unwrap()["kind"], "http");
    assert_eq!(error.status, Some(403));
}

#[test]
fn no_result_contains_token() {
    fn assert_clean<T: serde::Serialize>(result: &T) {
        let text = serde_json::to_string(result).unwrap();
        assert!(!text.contains(TOKEN), "{text}");
    }

    let cases: [(u16, &'static [(&'static str, &'static str)]); 4] = [
        (200, &[]),
        (401, &[]),
        (
            403,
            &[
                ("x-ratelimit-remaining", "0"),
                ("x-ratelimit-reset", "1700000000"),
            ],
        ),
        (500, &[]),
    ];
    for (status, headers) in cases {
        // Error responses echo the token, as a hostile or buggy upstream could.
        let body = if status == 200 { "{}" } else { TOKEN_BODY };
        let server = TestServer::start(status, headers, body);
        match send(&server, request("GET", "/user/repos")) {
            Ok(response) => assert_clean(&response),
            Err(error) => assert_clean(&error),
        }
    }

    let server = TestServer::start(200, &[], "{}");
    assert_clean(&send(&server, request("DELETE", "/repos/o/r")).unwrap_err());

    let no_token = GithubClient::new(&server.url)
        .send_in(
            &MemoryToken(None),
            request("GET", "/user/repos"),
            &utc_plus_one(),
        )
        .unwrap_err();
    assert_eq!(serde_json::to_value(&no_token).unwrap()["kind"], "no_token");
    assert_clean(&no_token);

    // Nothing listens on this port after the listener is dropped.
    let closed = {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        format!("http://{}", listener.local_addr().unwrap())
    };
    let unreachable = GithubClient::new(&closed)
        .send_in(
            &with_token(),
            request("GET", "/user/repos"),
            &utc_plus_one(),
        )
        .unwrap_err();
    assert_eq!(
        serde_json::to_value(&unreachable).unwrap()["kind"],
        "network"
    );
    assert_clean(&unreachable);
}
