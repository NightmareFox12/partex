mod auth;
mod branches;
mod cli;
mod common;
mod config;
mod error;
mod health;
mod password;
mod permissions;
mod roles;
mod throttle;
mod users;

use std::{error::Error, time::Duration};

use axum::{
    Router,
    extract::FromRef,
    routing::{get, post, put},
};
use sqlx::{PgPool, postgres::PgPoolOptions};
use tracing_subscriber::EnvFilter;

use crate::{config::Config, throttle::LoginThrottle};

#[derive(Clone, FromRef)]
struct AppState {
    pool: PgPool,
    throttle: LoginThrottle,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    dotenvy::dotenv().ok();
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")),
        )
        .init();

    let config = Config::from_env()?;

    // Conexión perezosa: la API arranca aunque la base esté caída un momento.
    let pool = PgPoolOptions::new()
        .max_connections(config.max_connections)
        .acquire_timeout(Duration::from_secs(5))
        .connect_lazy_with(config.database);

    let args: Vec<String> = std::env::args().skip(1).collect();
    if !args.is_empty() {
        return cli::run(&args, &pool).await;
    }

    let app = Router::new()
        .route("/", get(health::health))
        .route("/health", get(health::health))
        .route("/api/auth/login", post(auth::login))
        .route("/api/auth/logout", post(auth::logout))
        .route("/api/auth/me", get(auth::me))
        .route("/api/branches", get(branches::list).post(branches::create))
        .route("/api/branches/{id}", put(branches::update))
        .route(
            "/api/branches/{id}/warehouses",
            post(branches::create_warehouse),
        )
        .route("/api/warehouses/{id}", put(branches::update_warehouse))
        .route("/api/users", get(users::list).post(users::create))
        .route("/api/users/options", get(users::options))
        .route("/api/users/{id}", put(users::update))
        .route("/api/users/{id}/password", put(users::set_password))
        .route("/api/roles", get(roles::list).post(roles::create))
        .route("/api/roles/{id}", put(roles::update).delete(roles::delete))
        .with_state(AppState {
            pool,
            throttle: LoginThrottle::default(),
        });

    let listener = tokio::net::TcpListener::bind(config.address).await?;
    tracing::info!("API en http://{}", config.address);
    axum::serve(listener, app)
        .with_graceful_shutdown(async {
            tokio::signal::ctrl_c().await.ok();
        })
        .await?;
    Ok(())
}
