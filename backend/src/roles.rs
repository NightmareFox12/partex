use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgConnection, PgPool, types::Uuid};

use crate::{
    auth::CurrentUser,
    common::{Created, found, optional, required},
    error::AppError,
    permissions::Grants,
};

const MANAGE: &str = "roles.manage";
/// Los mismos de `frontend/src/lib/accents.ts`; todos se leen bien en claro y oscuro.
const COLORS: [&str; 6] = ["slate", "blue", "emerald", "amber", "pink", "violet"];

#[derive(Serialize, FromRow)]
pub struct Role {
    id: Uuid,
    name: String,
    description: Option<String>,
    theme_color: Option<String>,
    is_system: bool,
    permissions: Vec<String>,
    user_count: i64,
    #[sqlx(skip)]
    can_manage: bool,
}

#[derive(Serialize, FromRow)]
pub struct Permission {
    key: String,
    description: String,
    /// Solo se pueden dar permisos que uno tiene.
    #[sqlx(skip)]
    can_give: bool,
}

#[derive(Serialize)]
pub struct Roles {
    roles: Vec<Role>,
    permissions: Vec<Permission>,
}

#[derive(Deserialize)]
pub struct RoleInput {
    name: String,
    description: Option<String>,
    theme_color: Option<String>,
    permissions: Vec<String>,
}

/// Un rol vale para toda la empresa: administrarlos exige el permiso en todas
/// las sucursales.
async fn grants(user: &CurrentUser, pool: &PgPool) -> Result<Grants, AppError> {
    let grants = user.grants(pool).await?;
    grants.require(MANAGE)?.require_all()?;
    Ok(grants)
}

pub async fn list(State(pool): State<PgPool>, user: CurrentUser) -> Result<Json<Roles>, AppError> {
    let grants = grants(&user, &pool).await?;
    let mut roles: Vec<Role> = sqlx::query_as(
        "select r.id, r.name, r.description, r.theme_color, r.is_system,
                array(select permission_key from public.role_permissions
                      where role_id = r.id order by 1) as permissions,
                (select count(distinct user_id) from public.user_roles
                 where role_id = r.id) as user_count
         from public.roles r order by r.is_system desc, lower(r.name)",
    )
    .fetch_all(&pool)
    .await?;
    let mut permissions: Vec<Permission> =
        sqlx::query_as("select key, description from public.permissions order by key")
            .fetch_all(&pool)
            .await?;

    for role in &mut roles {
        role.can_manage = grants.cover(&role.permissions, None);
    }
    for permission in &mut permissions {
        permission.can_give = grants.cover(std::slice::from_ref(&permission.key), None);
    }
    Ok(Json(Roles { roles, permissions }))
}

pub async fn create(
    State(pool): State<PgPool>,
    user: CurrentUser,
    Json(input): Json<RoleInput>,
) -> Result<(StatusCode, Json<Created>), AppError> {
    let grants = grants(&user, &pool).await?;
    let name = required("name", &input.name, 40)?;
    let description = optional("description", input.description.as_deref(), 120)?;
    let color = color(input.theme_color)?;
    check_permissions(&grants, &input.permissions)?;

    let mut tx = pool.begin().await?;
    let id = sqlx::query_scalar(
        "insert into public.roles (name, description, theme_color)
         values ($1, $2, $3) returning id",
    )
    .bind(name)
    .bind(description)
    .bind(color)
    .fetch_one(&mut *tx)
    .await
    .map_err(save_error)?;
    save_permissions(&mut tx, id, &input.permissions).await?;
    tx.commit().await?;
    Ok((StatusCode::CREATED, Json(Created { id })))
}

/// De un rol del sistema solo cambia el color: siempre conserva sus permisos.
pub async fn update(
    State(pool): State<PgPool>,
    user: CurrentUser,
    Path(id): Path<Uuid>,
    Json(input): Json<RoleInput>,
) -> Result<StatusCode, AppError> {
    let grants = grants(&user, &pool).await?;
    let is_system = require_target(&pool, &grants, id).await?;
    let color = color(input.theme_color)?;
    if is_system {
        let result = sqlx::query("update public.roles set theme_color = $2 where id = $1")
            .bind(id)
            .bind(color)
            .execute(&pool)
            .await?;
        return found(result.rows_affected());
    }
    let name = required("name", &input.name, 40)?;
    let description = optional("description", input.description.as_deref(), 120)?;
    check_permissions(&grants, &input.permissions)?;

    let mut tx = pool.begin().await?;
    let result = sqlx::query(
        "update public.roles set name = $2, description = $3, theme_color = $4 where id = $1",
    )
    .bind(id)
    .bind(name)
    .bind(description)
    .bind(color)
    .execute(&mut *tx)
    .await
    .map_err(save_error)?;
    let status = found(result.rows_affected())?;
    save_permissions(&mut tx, id, &input.permissions).await?;
    tx.commit().await?;
    Ok(status)
}

pub async fn delete(
    State(pool): State<PgPool>,
    user: CurrentUser,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    let grants = grants(&user, &pool).await?;
    if require_target(&pool, &grants, id).await? {
        return Err(AppError::Forbidden);
    }
    let result = sqlx::query("delete from public.roles where id = $1 and not is_system")
        .bind(id)
        .execute(&pool)
        .await
        .map_err(save_error)?;
    found(result.rows_affected())
}

/// Si es un rol del sistema. Falla si tiene permisos que quien pregunta no tiene.
async fn require_target(pool: &PgPool, grants: &Grants, id: Uuid) -> Result<bool, AppError> {
    let (is_system, permissions): (bool, Vec<String>) = sqlx::query_as(
        "select is_system, array(select permission_key from public.role_permissions
                                 where role_id = r.id)
         from public.roles r where id = $1",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?
    .ok_or(AppError::NotFound)?;
    if !grants.cover(&permissions, None) {
        return Err(AppError::Forbidden);
    }
    Ok(is_system)
}

fn check_permissions(grants: &Grants, permissions: &[String]) -> Result<(), AppError> {
    if permissions.is_empty() {
        return Err(AppError::invalid(
            "permissions",
            "Marca al menos un permiso.",
        ));
    }
    if !grants.cover(permissions, None) {
        return Err(AppError::invalid(
            "permissions",
            "No puedes dar permisos que tú no tienes.",
        ));
    }
    Ok(())
}

async fn save_permissions(
    tx: &mut PgConnection,
    role: Uuid,
    permissions: &[String],
) -> Result<(), AppError> {
    sqlx::query(
        "delete from public.role_permissions
         where role_id = $1 and permission_key <> all($2)",
    )
    .bind(role)
    .bind(permissions)
    .execute(&mut *tx)
    .await?;
    sqlx::query(
        "insert into public.role_permissions (role_id, permission_key)
         select $1, unnest($2::text[]) on conflict do nothing",
    )
    .bind(role)
    .bind(permissions)
    .execute(&mut *tx)
    .await?;
    Ok(())
}

fn color(value: Option<String>) -> Result<Option<String>, AppError> {
    match value {
        Some(color) if !COLORS.contains(&color.as_str()) => Err(AppError::invalid(
            "theme_color",
            "Elige un color de la lista.",
        )),
        color => Ok(color),
    }
}

fn save_error(error: sqlx::Error) -> AppError {
    match error.as_database_error().and_then(|e| e.constraint()) {
        Some("roles_name_key") => AppError::Conflict {
            field: "name",
            message: "Ya existe un rol con ese nombre.",
        },
        Some("user_roles_role_id_fkey") => {
            AppError::InUse("Hay usuarios con este rol. Asígnales otro antes de borrarlo.")
        }
        _ => error.into(),
    }
}
