//! Shared test helpers; the cases live in `tests/`.

use super::{GithubClient, GithubError, GithubRequest, GithubResponse, TokenSource};
use chrono::FixedOffset;
use serde_json::json;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpListener;
use std::sync::{Arc, Mutex};
use std::thread;

mod allowlist;
mod etag;
mod responses;
mod session;

const TOKEN: &str = "ghp_secret_token_value";
const ETAG_HEADERS: &[(&str, &str)] = &[("ETag", "\"v1\"")];

struct MemoryToken(Option<String>);

impl TokenSource for MemoryToken {
    fn token(&self) -> Option<String> {
        self.0.clone()
    }
}

fn with_token() -> MemoryToken {
    MemoryToken(Some(TOKEN.to_string()))
}

#[derive(Debug, Clone)]
struct Recorded {
    method: String,
    path: String,
    authorization: Option<String>,
    if_none_match: Option<String>,
    body: String,
}

type Canned = (u16, &'static [(&'static str, &'static str)], &'static str);

struct TestServer {
    url: String,
    requests: Arc<Mutex<Vec<Recorded>>>,
}

impl TestServer {
    /// Serves every request with the same canned response, one request per connection.
    fn start(
        status: u16,
        headers: &'static [(&'static str, &'static str)],
        body: &'static str,
    ) -> Self {
        Self::start_sequence(vec![(status, headers, body)])
    }

    /// Serves the responses in order; the last one repeats when the list runs out.
    fn start_sequence(responses: Vec<Canned>) -> Self {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        let requests = Arc::new(Mutex::new(Vec::new()));
        let log = Arc::clone(&requests);
        thread::spawn(move || {
            let mut served = 0usize;
            for stream in listener.incoming() {
                let Ok(mut stream) = stream else { continue };
                let mut reader = BufReader::new(stream.try_clone().unwrap());
                let mut request_line = String::new();
                if reader.read_line(&mut request_line).unwrap_or(0) == 0 {
                    continue;
                }
                let mut parts = request_line.split_whitespace();
                let method = parts.next().unwrap_or("").to_string();
                let path = parts.next().unwrap_or("").to_string();
                let mut authorization = None;
                let mut if_none_match = None;
                let mut length = 0usize;
                loop {
                    let mut line = String::new();
                    reader.read_line(&mut line).unwrap();
                    let line = line.trim_end();
                    if line.is_empty() {
                        break;
                    }
                    if let Some((name, value)) = line.split_once(':') {
                        match name.to_ascii_lowercase().as_str() {
                            "authorization" => authorization = Some(value.trim().to_string()),
                            "if-none-match" => if_none_match = Some(value.trim().to_string()),
                            "content-length" => length = value.trim().parse().unwrap_or(0),
                            _ => {}
                        }
                    }
                }
                let mut payload = vec![0u8; length];
                reader.read_exact(&mut payload).unwrap();
                log.lock().unwrap().push(Recorded {
                    method,
                    path,
                    authorization,
                    if_none_match,
                    body: String::from_utf8_lossy(&payload).to_string(),
                });
                let (status, headers, body) = responses[served.min(responses.len() - 1)];
                served += 1;
                let mut response = format!(
                    "HTTP/1.1 {status} X\r\nContent-Type: application/json\r\nConnection: close\r\nContent-Length: {}\r\n",
                    body.len()
                );
                for (name, value) in headers {
                    response.push_str(&format!("{name}: {value}\r\n"));
                }
                response.push_str("\r\n");
                response.push_str(body);
                let _ = stream.write_all(response.as_bytes());
            }
        });
        Self { url, requests }
    }

    fn recorded(&self) -> Vec<Recorded> {
        self.requests.lock().unwrap().clone()
    }
}

fn request(method: &str, path: &str) -> GithubRequest {
    let body = (method == "POST").then(|| {
        if path.ends_with("/dispatches") {
            json!({ "ref": "main", "inputs": { "stage": "plan" } })
        } else {
            json!({ "x": 1 })
        }
    });
    GithubRequest {
        method: method.to_string(),
        path: path.to_string(),
        query: vec![],
        body,
    }
}

fn utc_plus_one() -> FixedOffset {
    FixedOffset::east_opt(3600).unwrap()
}

fn send(server: &TestServer, request: GithubRequest) -> Result<GithubResponse, GithubError> {
    GithubClient::new(&server.url).send_in(&with_token(), request, &utc_plus_one())
}
