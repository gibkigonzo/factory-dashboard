//! Token storage in the system keychain (macOS Keychain, Android Keystore).
//! There is no in-memory fallback: on other systems the store reports an error.

use keyring_core::Entry;

const SERVICE: &str = "com.gibkigonzo.factorydashboard";
const ACCOUNT: &str = "github";

#[derive(Debug, PartialEq, Eq)]
pub struct StoreError;

/// Where the token lives. The token never leaves the native side.
pub trait TokenStore: Send + Sync {
    fn get(&self) -> Result<Option<String>, StoreError>;
    fn set(&self, token: &str) -> Result<(), StoreError>;
    fn delete(&self) -> Result<(), StoreError>;
}

/// Installs the native keychain as the default `keyring-core` store.
pub fn init_native_store() {
    #[cfg(target_os = "macos")]
    if let Ok(store) = apple_native_keyring_store::keychain::Store::new() {
        keyring_core::set_default_store(store);
    }
    #[cfg(target_os = "android")]
    if let Ok(store) = android_native_keyring_store::Store::new() {
        keyring_core::set_default_store(store);
    }
}

pub struct KeyringStore;

impl KeyringStore {
    fn entry() -> Result<Entry, StoreError> {
        Entry::new(SERVICE, ACCOUNT).map_err(|_| StoreError)
    }
}

impl TokenStore for KeyringStore {
    fn get(&self) -> Result<Option<String>, StoreError> {
        match Self::entry()?.get_password() {
            Ok(token) => Ok(Some(token)),
            Err(keyring_core::Error::NoEntry) => Ok(None),
            Err(_) => Err(StoreError),
        }
    }

    fn set(&self, token: &str) -> Result<(), StoreError> {
        Self::entry()?.set_password(token).map_err(|_| StoreError)
    }

    fn delete(&self) -> Result<(), StoreError> {
        match Self::entry()?.delete_credential() {
            Ok(()) | Err(keyring_core::Error::NoEntry) => Ok(()),
            Err(_) => Err(StoreError),
        }
    }
}
