//! Allowlist of GitHub API operations the app may perform (CLAUDE.md, Architektura).
//! Everything not listed here is blocked before any request is made.

use serde_json::Value;

const GET_PATTERNS: &[&str] = &[
    "/user",
    "/user/repos",
    "/repos/{}/{}",
    "/repos/{}/{}/contents",
    "/repos/{}/{}/contents/{path*}",
    "/repos/{}/{}/issues",
    "/repos/{}/{}/issues/{n}",
    "/repos/{}/{}/issues/{n}/comments",
    "/repos/{}/{}/issues/{n}/reactions",
    "/repos/{}/{}/issues/comments/{n}/reactions",
    "/repos/{}/{}/pulls",
    "/repos/{}/{}/pulls/{n}",
    "/repos/{}/{}/actions/runs",
    "/repos/{}/{}/actions/workflows/{}/runs",
];

const POST_PATTERNS: &[&str] = &[
    "/repos/{}/{}/issues",
    "/repos/{}/{}/issues/{n}/comments",
    "/repos/{}/{}/issues/{n}/reactions",
    "/repos/{}/{}/issues/{n}/labels",
    "/repos/{}/{}/issues/comments/{n}/reactions",
    "/repos/{}/{}/actions/workflows/factory.yml/dispatches",
];

/// The only branch the factory workflow may be dispatched on.
const DISPATCH_REF: &str = "main";

fn is_dispatch_path(path: &str) -> bool {
    path.starts_with("/repos/") && path.ends_with("/dispatches")
}

fn has_dispatch_ref(body: Option<&Value>) -> bool {
    body.and_then(|b| b.get("ref"))
        .and_then(Value::as_str)
        .is_some_and(|r| r == DISPATCH_REF)
}

/// A path segment made only of safe characters; `.` and `..` are not allowed.
fn is_safe_segment(segment: &str) -> bool {
    !segment.is_empty()
        && segment != "."
        && segment != ".."
        && segment
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
}

fn is_number(segment: &str) -> bool {
    !segment.is_empty() && segment.len() <= 18 && segment.chars().all(|c| c.is_ascii_digit())
}

fn matches_pattern(pattern: &str, segments: &[&str]) -> bool {
    let parts: Vec<&str> = pattern.split('/').skip(1).collect();
    for (i, part) in parts.iter().enumerate() {
        if *part == "{path*}" {
            let rest = &segments[i.min(segments.len())..];
            return !rest.is_empty() && rest.iter().all(|s| is_safe_segment(s));
        }
        let Some(segment) = segments.get(i) else {
            return false;
        };
        let ok = match *part {
            "{}" => is_safe_segment(segment),
            "{n}" => is_number(segment),
            literal => literal == *segment,
        };
        if !ok {
            return false;
        }
    }
    parts.len() == segments.len()
}

/// Whether the method and path are on the allowlist. `path` has no query string.
pub fn is_allowed(method: &str, path: &str) -> bool {
    let patterns = match method {
        "GET" => GET_PATTERNS,
        "POST" => POST_PATTERNS,
        _ => return false,
    };
    let Some(rest) = path.strip_prefix('/') else {
        return false;
    };
    let segments: Vec<&str> = rest.split('/').collect();
    patterns.iter().any(|p| matches_pattern(p, &segments))
}

/// Like `is_allowed`, and a workflow dispatch must also carry `"ref": "main"`.
pub fn is_allowed_request(method: &str, path: &str, body: Option<&Value>) -> bool {
    if !is_allowed(method, path) {
        return false;
    }
    if method == "POST" && is_dispatch_path(path) {
        return has_dispatch_ref(body);
    }
    true
}
