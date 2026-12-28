use std::borrow::Cow;

use axum::{
    Json,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde_json::json;

pub enum AppError {
    Unauthorized,
    InvalidCredentials,
    TooManyAttempts,
    Forbidden,
    NotFound,
    /// Un campo del formulario no es válido.
    Invalid {
        field: &'static str,
        message: Cow<'static, str>,
    },
    /// El valor de un campo ya está en uso.
    Conflict {
        field: &'static str,
        message: &'static str,
    },
    /// No se puede borrar: algo lo está usando.
    InUse(&'static str),
    Internal,
}

impl AppError {
    pub fn invalid(field: &'static str, message: impl Into<Cow<'static, str>>) -> Self {
        Self::Invalid {
            field,
            message: message.into(),
        }
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let field = match &self {
            Self::Invalid { field, .. } | Self::Conflict { field, .. } => Some(*field),
            _ => None,
        };
        let (status, code, message): (_, _, Cow<'static, str>) = match self {
            Self::Unauthorized => (
                StatusCode::UNAUTHORIZED,
                "unauthorized",
                "Inicia sesión para continuar.".into(),
            ),
            Self::InvalidCredentials => (
                StatusCode::UNAUTHORIZED,
                "invalid_credentials",
                "Correo o contraseña incorrectos.".into(),
            ),
            Self::TooManyAttempts => (
                StatusCode::TOO_MANY_REQUESTS,
                "too_many_attempts",
                "Demasiados intentos. Espera unos minutos.".into(),
            ),
            Self::Forbidden => (
                StatusCode::FORBIDDEN,
                "forbidden",
                "Tu rol no permite hacer esto.".into(),
            ),
            Self::NotFound => (
                StatusCode::NOT_FOUND,
                "not_found",
                "No se encontró. Puede que ya no exista.".into(),
            ),
            Self::Invalid { message, .. } => (StatusCode::UNPROCESSABLE_ENTITY, "invalid", message),
            Self::Conflict { message, .. } => (StatusCode::CONFLICT, "conflict", message.into()),
            Self::InUse(message) => (StatusCode::CONFLICT, "in_use", message.into()),
            Self::Internal => (
                StatusCode::INTERNAL_SERVER_ERROR,
                "internal",
                "Algo falló en el servidor. Intenta de nuevo.".into(),
            ),
        };
        let mut body = json!({ "error": code, "message": message });
        if let Some(field) = field {
            body["field"] = field.into();
        }
        (status, Json(body)).into_response()
    }
}

impl From<sqlx::Error> for AppError {
    fn from(error: sqlx::Error) -> Self {
        // El detalle queda en el log; al cliente no se le muestra.
        tracing::error!(%error, "falló una consulta");
        Self::Internal
    }
}
