//! Test doubles shared by the Rust tests.

use crate::auth::{StoreError, TokenStore};
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};

/// In-memory store: exists only in tests, never in production code.
#[derive(Default)]
pub struct MemoryStore {
    token: Mutex<Option<String>>,
    fail_delete: AtomicBool,
}

impl MemoryStore {
    pub fn with_token(token: &str) -> Self {
        Self {
            token: Mutex::new(Some(token.to_string())),
            fail_delete: AtomicBool::new(false),
        }
    }

    /// Makes every following `delete` fail and leave the token in place.
    pub fn fail_deletes(&self) {
        self.fail_delete.store(true, Ordering::SeqCst);
    }
}

impl TokenStore for MemoryStore {
    fn get(&self) -> Result<Option<String>, StoreError> {
        Ok(self.token.lock().unwrap().clone())
    }

    fn set(&self, token: &str) -> Result<(), StoreError> {
        *self.token.lock().unwrap() = Some(token.to_string());
        Ok(())
    }

    fn delete(&self) -> Result<(), StoreError> {
        if self.fail_delete.load(Ordering::SeqCst) {
            return Err(StoreError);
        }
        *self.token.lock().unwrap() = None;
        Ok(())
    }
}
