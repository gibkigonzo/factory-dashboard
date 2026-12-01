// Rust aplikacji: logowanie do GitHuba, token w pęku kluczy i komenda zapytań do API (CLAUDE.md, Architektura).
mod auth;
mod github;

#[cfg(test)]
mod test_support;
#[cfg(test)]
mod tests;

use std::sync::Arc;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    auth::init_native_store();
    let client = Arc::new(github::GithubClient::new(github::API_BASE));
    let service = Arc::new(auth::AuthService::new(
        auth::GITHUB_BASE,
        Arc::new(auth::KeyringStore),
        Arc::clone(&client),
    ));
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(github::GithubState::new(client, service.clone()))
        .manage(service)
        .invoke_handler(tauri::generate_handler![
            github::github_request,
            auth::auth_start,
            auth::auth_wait,
            auth::auth_cancel,
            auth::auth_status,
            auth::auth_logout
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
