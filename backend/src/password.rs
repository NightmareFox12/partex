use std::sync::LazyLock;

use argon2::{
    Argon2,
    password_hash::{
        Error, PasswordHash, PasswordHasher, PasswordVerifier, SaltString, rand_core::OsRng,
    },
};

use crate::error::AppError;

pub const MIN_CHARS: usize = 10;
pub const MAX_BYTES: usize = 256;

/// Se compara contra este hash cuando el correo no existe, para que la
/// respuesta tarde lo mismo y no revele qué correos están registrados.
static DUMMY_HASH: LazyLock<String> =
    LazyLock::new(|| hash("sin-usuario").expect("hash de relleno"));

/// Lento a propósito: llamar dentro de `spawn_blocking`.
pub fn hash(password: &str) -> Result<String, Error> {
    let salt = SaltString::generate(&mut OsRng);
    Ok(Argon2::default()
        .hash_password(password.as_bytes(), &salt)?
        .to_string())
}

/// Revisa el largo de una contraseña nueva y devuelve su hash.
pub async fn hash_new(password: String) -> Result<String, AppError> {
    if password.chars().count() < MIN_CHARS || password.len() > MAX_BYTES {
        return Err(AppError::invalid(
            "password",
            format!("Usa mínimo {MIN_CHARS} caracteres."),
        ));
    }
    tokio::task::spawn_blocking(move || hash(&password))
        .await
        .map_err(|error| error.to_string())
        .and_then(|result| result.map_err(|error| error.to_string()))
        .map_err(|error| {
            tracing::error!(%error, "no se pudo generar el hash de la contraseña");
            AppError::Internal
        })
}

/// Lento a propósito: llamar dentro de `spawn_blocking`.
pub fn verify(password: &str, stored: Option<&str>) -> bool {
    let expected = stored.unwrap_or(&DUMMY_HASH);
    let matches = PasswordHash::new(expected).is_ok_and(|parsed| {
        Argon2::default()
            .verify_password(password.as_bytes(), &parsed)
            .is_ok()
    });
    matches && stored.is_some()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_right_password_matches() {
        let stored = hash("clave correcta").unwrap();
        assert!(stored.starts_with("$argon2id$"));
        assert!(verify("clave correcta", Some(&stored)));
        assert!(!verify("otra clave", Some(&stored)));
    }

    #[test]
    fn missing_user_never_matches() {
        assert!(!verify("sin-usuario", None));
    }
}
