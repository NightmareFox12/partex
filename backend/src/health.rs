use axum::{Json, extract::State, http::StatusCode};
use serde::Serialize;
use sqlx::PgPool;

#[derive(Serialize)]
pub struct Health {
    status: &'static str,
    database: &'static str,
    message: &'static str,
}

/// 200 si la API y la base de datos responden; 503 si la base no contesta.
pub async fn health(State(pool): State<PgPool>) -> (StatusCode, Json<Health>) {
    match sqlx::query("select 1").execute(&pool).await {
        Ok(_) => (
            StatusCode::OK,
            Json(Health {
                status: "ok",
                database: "ok",
                message: "Partex API funcionando y conectada a la base de datos",
            }),
        ),
        Err(error) => {
            // El detalle queda en el log; al cliente no se le muestra.
            tracing::error!(%error, "la base de datos no responde");
            (
                StatusCode::SERVICE_UNAVAILABLE,
                Json(Health {
                    status: "degraded",
                    database: "error",
                    message: "Partex API funcionando, pero sin conexión a la base de datos",
                }),
            )
        }
    }
}
