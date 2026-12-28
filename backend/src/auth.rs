use axum::{
    Json,
    extract::{FromRef, FromRequestParts, State},
    http::{StatusCode, request::Parts},
};
use axum_extra::extract::cookie::{Cookie, CookieJar, SameSite};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use sqlx::{FromRow, PgPool, types::Uuid};

use crate::{error::AppError, password, throttle::LoginThrottle};

const COOKIE_NAME: &str = "partex_session";
const SESSION_DAYS: i32 = 7;
const MAX_PASSWORD_BYTES: usize = 256;

#[derive(Deserialize)]
pub struct Credentials {
    email: String,
    password: String,
}

#[derive(Serialize, FromRow)]
pub struct Assignment {
    role: String,
    theme_color: Option<String>,
    /// null = el rol vale en todas las sucursales.
    branch_id: Option<String>,
    branch_name: Option<String>,
    permissions: Vec<String>,
}

#[derive(Serialize)]
pub struct SessionInfo {
    full_name: String,
    email: String,
    assignments: Vec<Assignment>,
}

/// Usuario de la petición. Ponerlo como argumento exige haber iniciado sesión.
#[derive(FromRow)]
pub struct CurrentUser {
    pub id: Uuid,
    full_name: String,
    email: String,
}

impl<S> FromRequestParts<S> for CurrentUser
where
    S: Send + Sync,
    PgPool: FromRef<S>,
{
    type Rejection = AppError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, AppError> {
        let jar = CookieJar::from_headers(&parts.headers);
        let token = jar.get(COOKIE_NAME).ok_or(AppError::Unauthorized)?;

        sqlx::query_as(
            "select u.id, u.full_name, u.email
             from public.sessions s
             join public.users u on u.id = s.user_id
             where s.token_hash = $1 and s.expires_at > now() and u.is_active",
        )
        .bind(hash_token(token.value()))
        .fetch_optional(&PgPool::from_ref(state))
        .await?
        .ok_or(AppError::Unauthorized)
    }
}

pub async fn login(
    State(pool): State<PgPool>,
    State(throttle): State<LoginThrottle>,
    jar: CookieJar,
    Json(credentials): Json<Credentials>,
) -> Result<(CookieJar, Json<SessionInfo>), AppError> {
    let email = credentials.email.trim().to_lowercase();
    if email.len() > 254 || credentials.password.len() > MAX_PASSWORD_BYTES {
        return Err(AppError::InvalidCredentials);
    }
    if throttle.is_blocked(&email) {
        return Err(AppError::TooManyAttempts);
    }

    let found: Option<(Uuid, String, Option<String>)> = sqlx::query_as(
        "select id, full_name, password_hash from public.users
         where email = $1 and is_active",
    )
    .bind(&email)
    .fetch_optional(&pool)
    .await?;

    let stored = found.as_ref().and_then(|(_, _, hash)| hash.clone());
    let valid = tokio::task::spawn_blocking(move || {
        password::verify(&credentials.password, stored.as_deref())
    })
    .await
    .map_err(|error| {
        tracing::error!(%error, "falló la verificación de la contraseña");
        AppError::Internal
    })?;

    let Some((id, full_name, _)) = found.filter(|_| valid) else {
        throttle.record_failure(&email);
        return Err(AppError::InvalidCredentials);
    };
    throttle.clear(&email);

    let token = new_token()?;
    sqlx::query("delete from public.sessions where user_id = $1 and expires_at <= now()")
        .bind(id)
        .execute(&pool)
        .await?;
    sqlx::query(
        "insert into public.sessions (token_hash, user_id, expires_at)
         values ($1, $2, now() + make_interval(days => $3))",
    )
    .bind(hash_token(&token))
    .bind(id)
    .bind(SESSION_DAYS)
    .execute(&pool)
    .await?;

    let user = CurrentUser {
        id,
        full_name,
        email,
    };
    let info = session_info(&pool, user).await?;
    Ok((jar.add(session_cookie(token)), Json(info)))
}

pub async fn me(
    State(pool): State<PgPool>,
    user: CurrentUser,
) -> Result<Json<SessionInfo>, AppError> {
    Ok(Json(session_info(&pool, user).await?))
}

pub async fn logout(
    State(pool): State<PgPool>,
    jar: CookieJar,
) -> Result<(CookieJar, StatusCode), AppError> {
    if let Some(token) = jar.get(COOKIE_NAME) {
        sqlx::query("delete from public.sessions where token_hash = $1")
            .bind(hash_token(token.value()))
            .execute(&pool)
            .await?;
    }
    let jar = jar.remove(Cookie::build(COOKIE_NAME).path("/"));
    Ok((jar, StatusCode::NO_CONTENT))
}

async fn session_info(pool: &PgPool, user: CurrentUser) -> Result<SessionInfo, AppError> {
    let assignments = sqlx::query_as(
        "select r.name as role, r.theme_color,
                b.id::text as branch_id, b.name as branch_name,
                array(select rp.permission_key from public.role_permissions rp
                      where rp.role_id = r.id order by 1) as permissions
         from public.user_roles ur
         join public.roles r on r.id = ur.role_id
         left join public.branches b on b.id = ur.branch_id
         where ur.user_id = $1
         order by ur.created_at, ur.id",
    )
    .bind(user.id)
    .fetch_all(pool)
    .await?;

    Ok(SessionInfo {
        full_name: user.full_name,
        email: user.email,
        assignments,
    })
}

/// 256 bits al azar, en hexadecimal.
fn new_token() -> Result<String, AppError> {
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(|error| {
        tracing::error!(%error, "el sistema no entregó números aleatorios");
        AppError::Internal
    })?;
    Ok(bytes.iter().map(|byte| format!("{byte:02x}")).collect())
}

fn hash_token(token: &str) -> Vec<u8> {
    Sha256::digest(token.as_bytes()).to_vec()
}

/// El navegador guarda el token, pero JavaScript no puede leerlo (HttpOnly).
fn session_cookie(token: String) -> Cookie<'static> {
    Cookie::build((COOKIE_NAME, token))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Strict)
        // En producción solo viaja por HTTPS; en desarrollo se usa http.
        .secure(!cfg!(debug_assertions))
        .max_age(time::Duration::days(SESSION_DAYS.into()))
        .build()
}
