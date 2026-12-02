use super::super::allowlist::is_allowed;
use super::{TOKEN, TestServer, request, send};
use serde_json::json;

const BLOCKED_MESSAGE: &str = "Ta operacja jest zablokowana w aplikacji";

const ALLOWED: &[(&str, &str)] = &[
    ("GET", "/user"),
    ("GET", "/user/repos"),
    ("GET", "/repos/o/r"),
    ("GET", "/repos/o/r/contents/docs/a.md"),
    ("GET", "/repos/o/r/issues"),
    ("GET", "/repos/o/r/issues/7"),
    ("GET", "/repos/o/r/issues/7/comments"),
    ("GET", "/repos/o/r/issues/7/reactions"),
    ("GET", "/repos/o/r/issues/comments/9/reactions"),
    ("GET", "/repos/o/r/pulls"),
    ("GET", "/repos/o/r/pulls/3"),
    ("GET", "/repos/o/r/actions/runs"),
    ("GET", "/repos/o/r/actions/workflows/ci.yml/runs"),
    ("POST", "/repos/o/r/issues"),
    ("POST", "/repos/o/r/issues/7/comments"),
    ("POST", "/repos/o/r/issues/7/reactions"),
    ("POST", "/repos/o/r/issues/comments/9/reactions"),
    ("POST", "/repos/o/r/issues/7/labels"),
    (
        "POST",
        "/repos/o/r/actions/workflows/factory.yml/dispatches",
    ),
];

/// Workflow dispatches that must be blocked: path, request body.
fn blocked_dispatches() -> Vec<(&'static str, Option<serde_json::Value>)> {
    let factory = "/repos/o/r/actions/workflows/factory.yml/dispatches";
    vec![
        (
            "/repos/o/r/actions/workflows/release.yml/dispatches",
            Some(json!({ "ref": "main" })),
        ),
        (
            "/repos/o/r/actions/workflows/ci.yml/dispatches",
            Some(json!({ "ref": "main" })),
        ),
        (
            "/repos/o/r/actions/workflows/12345/dispatches",
            Some(json!({ "ref": "main" })),
        ),
        (factory, Some(json!({ "ref": "develop" }))),
        (factory, Some(json!({ "ref": "refs/heads/main" }))),
        (factory, Some(json!({ "ref": 1 }))),
        (factory, Some(json!({ "inputs": { "stage": "plan" } }))),
        (factory, Some(json!("main"))),
        (factory, None),
    ]
}

const BLOCKED: &[(&str, &str)] = &[
    ("DELETE", "/repos/o/r"),
    ("PATCH", "/repos/o/r"),
    ("PUT", "/repos/o/r/pulls/1/merge"),
    ("PUT", "/repos/o/r/contents/a.md"),
    ("POST", "/repos/o/r/pulls/1/merge"),
    ("POST", "/repos/o/r"),
    ("GET", "/user/emails"),
    ("POST", "/user"),
    ("GET", "/repos/o/r/../../admin"),
    ("GET", "/repos/o/r/contents/../secret"),
    ("GET", "https://evil.example/repos/o/r"),
    ("GET", "//evil.example/repos/o/r"),
];

#[test]
fn allowed_operations_reach_test_server() {
    for (method, path) in ALLOWED {
        let server = TestServer::start(200, &[], "{\"ok\":true}");
        let response = send(&server, request(method, path))
            .unwrap_or_else(|e| panic!("{method} {path}: {e:?}"));
        assert_eq!(response.status, 200, "{method} {path}");
        assert_eq!(response.body, json!({ "ok": true }));
        let recorded = server.recorded();
        assert_eq!(recorded.len(), 1, "{method} {path}");
        assert_eq!(recorded[0].method, *method);
        assert_eq!(recorded[0].path, *path);
        assert_eq!(
            recorded[0].authorization.as_deref(),
            Some(format!("Bearer {TOKEN}").as_str())
        );
    }
}

#[test]
fn blocked_operations_never_reach_server() {
    let server = TestServer::start(200, &[], "{}");
    for (method, path) in BLOCKED {
        let error = send(&server, request(method, path)).unwrap_err();
        assert_eq!(error.message, BLOCKED_MESSAGE, "{method} {path}");
        assert_eq!(serde_json::to_value(&error).unwrap()["kind"], "blocked");
    }
    assert_eq!(server.recorded().len(), 0);
}

#[test]
fn blocked_dispatches_never_reach_server() {
    let server = TestServer::start(200, &[], "{}");
    for (path, body) in blocked_dispatches() {
        let mut req = request("POST", path);
        req.body = body.clone();
        let error = send(&server, req).unwrap_err();
        assert_eq!(error.message, BLOCKED_MESSAGE, "{path} {body:?}");
        assert_eq!(serde_json::to_value(&error).unwrap()["kind"], "blocked");
    }
    assert_eq!(server.recorded().len(), 0);
}

#[test]
fn allowlist_rejects_traversal_encoded_segments_and_unknown_methods() {
    let rejected = [
        ("GET", "repos/o/r"),
        ("GET", "/repos/o/r/"),
        ("GET", "/repos//r"),
        ("GET", "/repos/./r"),
        ("GET", "/repos/o/r/issues/%2e%2e"),
        ("GET", "/repos/o/r/issues/abc"),
        ("GET", "/repos/o/r/issues/7?x=1"),
        ("GET", "/repos/o/r/issues/7#frag"),
        ("GET", "/repos/o/r/contents/a\\b"),
        ("GET", "/repos/o/r/contents/a//b"),
        ("get", "/repos/o/r"),
        ("HEAD", "/repos/o/r"),
        ("OPTIONS", "/repos/o/r"),
        ("PUT", "/repos/o/r/issues/7/labels"),
        (
            "POST",
            "/repos/o/r/actions/workflows/release.yml/dispatches",
        ),
        ("POST", "/repos/o/r/actions/workflows/12345/dispatches"),
        (
            "POST",
            "/repos/o/r/actions/workflows/Factory.yml/dispatches",
        ),
    ];
    for (method, path) in rejected {
        assert!(!is_allowed(method, path), "{method} {path}");
    }
    for (method, path) in ALLOWED {
        assert!(is_allowed(method, path), "{method} {path}");
    }
}
