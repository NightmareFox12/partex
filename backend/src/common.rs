//! Piezas que comparten los módulos: respuestas y validación de campos.

use axum::http::StatusCode;
use serde::Serialize;
use sqlx::types::Uuid;

use crate::error::AppError;

#[derive(Serialize)]
pub struct Created {
    pub id: Uuid,
}

/// 404 si la consulta no tocó ninguna fila.
pub fn found(rows: u64) -> Result<StatusCode, AppError> {
    match rows {
        0 => Err(AppError::NotFound),
        _ => Ok(StatusCode::NO_CONTENT),
    }
}

pub fn required(field: &'static str, value: &str, max: usize) -> Result<String, AppError> {
    optional(field, Some(value), max)?
        .ok_or_else(|| AppError::invalid(field, "Este campo es obligatorio."))
}

/// Un texto en blanco se guarda como null.
pub fn optional(
    field: &'static str,
    value: Option<&str>,
    max: usize,
) -> Result<Option<String>, AppError> {
    let value = value.unwrap_or_default().trim();
    if value.chars().count() > max || value.chars().any(char::is_control) {
        return Err(AppError::invalid(
            field,
            format!("Escribe un texto de máximo {max} caracteres."),
        ));
    }
    Ok((!value.is_empty()).then(|| value.to_owned()))
}
