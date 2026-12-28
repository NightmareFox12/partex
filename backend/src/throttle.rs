use std::{
    collections::HashMap,
    sync::{Arc, Mutex, PoisonError},
    time::{Duration, Instant},
};

const MAX_FAILURES: u32 = 5;
const WINDOW: Duration = Duration::from_secs(5 * 60);

/// Fallos de login por correo. Vive en memoria: la API es un solo proceso.
#[derive(Clone, Default)]
pub struct LoginThrottle(Arc<Mutex<HashMap<String, (u32, Instant)>>>);

impl LoginThrottle {
    pub fn is_blocked(&self, email: &str) -> bool {
        let attempts = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        attempts
            .get(email)
            .is_some_and(|(count, since)| *count >= MAX_FAILURES && since.elapsed() < WINDOW)
    }

    pub fn record_failure(&self, email: &str) {
        let mut attempts = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        attempts.retain(|_, (_, since)| since.elapsed() < WINDOW);
        attempts
            .entry(email.to_owned())
            .or_insert((0, Instant::now()))
            .0 += 1;
    }

    pub fn clear(&self, email: &str) {
        let mut attempts = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        attempts.remove(email);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blocks_only_the_email_that_failed() {
        let throttle = LoginThrottle::default();
        for _ in 0..MAX_FAILURES {
            assert!(!throttle.is_blocked("a@x.com"));
            throttle.record_failure("a@x.com");
        }
        assert!(throttle.is_blocked("a@x.com"));
        assert!(!throttle.is_blocked("b@x.com"));
        throttle.clear("a@x.com");
        assert!(!throttle.is_blocked("a@x.com"));
    }
}
