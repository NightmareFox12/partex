use std::collections::{HashMap, HashSet};

use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgConnection, PgPool, types::Uuid};

use crate::{
    auth::CurrentUser,
    common::{Created, optional, required},
    error::AppError,
    password,
    permissions::{BranchScope, Grants},
    throttle::LoginThrottle,
};

const VIEW: &str = "users.view";
const MANAGE: &str = "users.manage";

#[derive(Serialize, FromRow)]
pub struct Assignment {
    #[serde(skip)]
    user_id: Uuid,
    role_id: Uuid,
    role: String,
    theme_color: Option<String>,
    /// null = el rol vale en todas las sucursales.
    branch_id: Option<Uuid>,
    branch_name: Option<String>,
    #[serde(skip)]
    permissions: Vec<String>,
}

#[derive(FromRow)]
struct UserRow {
    id: Uuid,
    full_name: String,
    email: String,
    phone: Option<String>,
    is_active: bool,
}

#[derive(Serialize)]
pub struct User {
    id: Uuid,
    full_name: String,
    email: String,
    phone: Option<String>,
    is_active: bool,
    assignments: Vec<Assignment>,
    is_self: bool,
    /// Si quien pregunta puede editarlo.
    can_manage: bool,
}

#[derive(Deserialize, Clone, Copy, PartialEq, Eq, Hash)]
pub struct AssignmentInput {
    role_id: Uuid,
    branch_id: Option<Uuid>,
}

#[derive(Deserialize)]
pub struct NewUser {
    password: String,
    #[serde(flatten)]
    profile: Profile,
}

#[derive(Deserialize)]
pub struct Profile {
    full_name: String,
    email: String,
    phone: Option<String>,
    #[serde(default = "active")]
    is_active: bool,
    assignments: Vec<AssignmentInput>,
}

#[derive(Deserialize)]
pub struct PasswordInput {
    password: String,
}

/// Lo que quien pregunta puede asignar: cada rol, con las sucursales donde
/// puede darlo.
#[derive(Serialize)]
pub struct Options {
    roles: Vec<RoleOption>,
    branches: Vec<BranchOption>,
}

#[derive(Serialize)]
struct RoleOption {
    id: Uuid,
    name: String,
    all_branches: bool,
    branch_ids: Vec<Uuid>,
}

#[derive(Serialize, FromRow)]
struct BranchOption {
    id: Uuid,
    name: String,
}

fn active() -> bool {
    true
}

pub async fn list(
    State(pool): State<PgPool>,
    user: CurrentUser,
) -> Result<Json<Vec<User>>, AppError> {
    let grants = user.grants(&pool).await?;
    let scope = grants.require(VIEW)?;
    let rows: Vec<UserRow> = sqlx::query_as(
        "select id, full_name, email, phone, is_active from public.users
         order by is_active desc, lower(full_name)",
    )
    .fetch_all(&pool)
    .await?;
    let mut assignments: HashMap<Uuid, Vec<Assignment>> = HashMap::new();
    for assignment in load_assignments(&pool, None).await? {
        assignments
            .entry(assignment.user_id)
            .or_default()
            .push(assignment);
    }

    let users = rows
        .into_iter()
        .map(|row| {
            let assignments = assignments.remove(&row.id).unwrap_or_default();
            User {
                is_self: row.id == user.id,
                can_manage: can_manage(&grants, &assignments),
                id: row.id,
                full_name: row.full_name,
                email: row.email,
                phone: row.phone,
                is_active: row.is_active,
                assignments,
            }
        })
        .filter(|user| is_visible(scope, &user.assignments))
        .collect();
    Ok(Json(users))
}

pub async fn options(
    State(pool): State<PgPool>,
    user: CurrentUser,
) -> Result<Json<Options>, AppError> {
    let grants = user.grants(&pool).await?;
    let scope = grants.require(MANAGE)?;
    let branches: Vec<BranchOption> = sqlx::query_as(
        "select id, name from public.branches
         where is_active and ($1::uuid[] is null or id = any($1))
         order by lower(name)",
    )
    .bind(scope.ids())
    .fetch_all(&pool)
    .await?;
    let roles: Vec<(Uuid, String, Vec<String>)> = sqlx::query_as(
        "select r.id, r.name, array(select permission_key from public.role_permissions
                                    where role_id = r.id)
         from public.roles r order by lower(r.name)",
    )
    .fetch_all(&pool)
    .await?;

    let can_give = |permissions: &[String], branch| {
        scope.contains(branch) && grants.cover(permissions, branch)
    };
    let roles = roles
        .into_iter()
        .map(|(id, name, permissions)| RoleOption {
            id,
            name,
            all_branches: can_give(&permissions, None),
            branch_ids: branches
                .iter()
                .map(|branch| branch.id)
                .filter(|id| can_give(&permissions, Some(*id)))
                .collect(),
        })
        .filter(|role| role.all_branches || !role.branch_ids.is_empty())
        .collect();
    Ok(Json(Options { roles, branches }))
}

pub async fn create(
    State(pool): State<PgPool>,
    user: CurrentUser,
    Json(input): Json<NewUser>,
) -> Result<(StatusCode, Json<Created>), AppError> {
    let grants = user.grants(&pool).await?;
    grants.require(MANAGE)?;
    let profile = input.profile;
    let full_name = required("full_name", &profile.full_name, 80)?;
    let email = email(&profile.email)?;
    let phone = optional("phone", profile.phone.as_deref(), 30)?;
    check_assignments(&pool, &grants, &profile.assignments).await?;
    let hash = password::hash_new(input.password).await?;

    // Todo o nada: no quedan usuarios sin rol.
    let mut tx = pool.begin().await?;
    let id: Uuid = sqlx::query_scalar(
        "insert into public.users (full_name, email, phone, is_active, password_hash)
         values ($1, $2, $3, $4, $5) returning id",
    )
    .bind(full_name)
    .bind(email)
    .bind(phone)
    .bind(profile.is_active)
    .bind(hash)
    .fetch_one(&mut *tx)
    .await
    .map_err(save_error)?;
    save_assignments(&mut tx, id, &profile.assignments).await?;
    tx.commit().await?;
    Ok((StatusCode::CREATED, Json(Created { id })))
}

pub async fn update(
    State(pool): State<PgPool>,
    user: CurrentUser,
    Path(id): Path<Uuid>,
    Json(input): Json<Profile>,
) -> Result<StatusCode, AppError> {
    let grants = user.grants(&pool).await?;
    let current = require_target(&pool, &grants, id).await?;
    let full_name = required("full_name", &input.full_name, 80)?;
    let email = email(&input.email)?;
    let phone = optional("phone", input.phone.as_deref(), 30)?;

    if id == user.id {
        // Así siempre queda al menos un administrador que puede entrar.
        if !input.is_active {
            return Err(AppError::invalid(
                "is_active",
                "No puedes desactivar tu propia cuenta.",
            ));
        }
        let before: HashSet<_> = current
            .iter()
            .map(|a| AssignmentInput {
                role_id: a.role_id,
                branch_id: a.branch_id,
            })
            .collect();
        if before != input.assignments.iter().copied().collect() {
            return Err(AppError::invalid(
                "assignments",
                "No puedes cambiar tus propios roles. Pídeselo a otro administrador.",
            ));
        }
    } else {
        check_assignments(&pool, &grants, &input.assignments).await?;
    }

    let mut tx = pool.begin().await?;
    sqlx::query(
        "update public.users set full_name = $2, email = $3, phone = $4, is_active = $5
         where id = $1",
    )
    .bind(id)
    .bind(full_name)
    .bind(email)
    .bind(phone)
    .bind(input.is_active)
    .execute(&mut *tx)
    .await
    .map_err(save_error)?;
    save_assignments(&mut tx, id, &input.assignments).await?;
    if !input.is_active {
        // Si lo reactivan, tendrá que volver a entrar.
        close_sessions(&mut tx, id).await?;
    }
    tx.commit().await?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn set_password(
    State(pool): State<PgPool>,
    State(throttle): State<LoginThrottle>,
    user: CurrentUser,
    Path(id): Path<Uuid>,
    Json(input): Json<PasswordInput>,
) -> Result<StatusCode, AppError> {
    let grants = user.grants(&pool).await?;
    require_target(&pool, &grants, id).await?;
    let hash = password::hash_new(input.password).await?;

    let mut tx = pool.begin().await?;
    let email: String = sqlx::query_scalar(
        "update public.users set password_hash = $2 where id = $1 returning email",
    )
    .bind(id)
    .bind(hash)
    .fetch_one(&mut *tx)
    .await?;
    close_sessions(&mut tx, id).await?;
    tx.commit().await?;
    // Si estaba bloqueado por fallar mucho, ya puede entrar con la nueva.
    throttle.clear(&email);
    Ok(StatusCode::NO_CONTENT)
}

async fn load_assignments(pool: &PgPool, user: Option<Uuid>) -> Result<Vec<Assignment>, AppError> {
    let assignments = sqlx::query_as(
        "select ur.user_id, ur.role_id, r.name as role, r.theme_color,
                ur.branch_id, b.name as branch_name,
                array(select permission_key from public.role_permissions
                      where role_id = r.id) as permissions
         from public.user_roles ur
         join public.roles r on r.id = ur.role_id
         left join public.branches b on b.id = ur.branch_id
         where $1::uuid is null or ur.user_id = $1
         order by ur.created_at, ur.id",
    )
    .bind(user)
    .fetch_all(pool)
    .await?;
    Ok(assignments)
}

fn is_visible(scope: &BranchScope, assignments: &[Assignment]) -> bool {
    scope.contains(None)
        || assignments
            .iter()
            .any(|a| a.branch_id.is_some() && scope.contains(a.branch_id))
}

/// Hay que alcanzar todos los roles de la persona: si no, alguien con menos
/// permisos podría cambiarle la contraseña a un administrador y entrar como él.
fn can_manage(grants: &Grants, assignments: &[Assignment]) -> bool {
    let Ok(scope) = grants.require(MANAGE) else {
        return false;
    };
    if assignments.is_empty() {
        return scope.contains(None);
    }
    assignments
        .iter()
        .all(|a| scope.contains(a.branch_id) && grants.cover(&a.permissions, a.branch_id))
}

/// Los roles de la persona, si quien pregunta puede administrarla.
async fn require_target(
    pool: &PgPool,
    grants: &Grants,
    id: Uuid,
) -> Result<Vec<Assignment>, AppError> {
    let scope = grants.require(MANAGE)?;
    let exists: bool = sqlx::query_scalar("select exists (select from public.users where id = $1)")
        .bind(id)
        .fetch_one(pool)
        .await?;
    let assignments = load_assignments(pool, Some(id)).await?;
    if !exists || !is_visible(scope, &assignments) {
        return Err(AppError::NotFound);
    }
    if !can_manage(grants, &assignments) {
        return Err(AppError::Forbidden);
    }
    Ok(assignments)
}

async fn check_assignments(
    pool: &PgPool,
    grants: &Grants,
    assignments: &[AssignmentInput],
) -> Result<(), AppError> {
    let invalid = |message: &'static str| Err(AppError::invalid("assignments", message));
    if assignments.is_empty() {
        return invalid("Asígnale al menos un rol.");
    }
    let scope = grants.require(MANAGE)?;
    let ids: Vec<Uuid> = assignments.iter().map(|a| a.role_id).collect();
    let roles: Vec<(Uuid, Vec<String>)> = sqlx::query_as(
        "select id, array(select permission_key from public.role_permissions
                          where role_id = r.id)
         from public.roles r where id = any($1)",
    )
    .bind(ids)
    .fetch_all(pool)
    .await?;
    let roles: HashMap<_, _> = roles.into_iter().collect();

    for assignment in assignments {
        let Some(permissions) = roles.get(&assignment.role_id) else {
            return invalid("Uno de los roles ya no existe.");
        };
        if !scope.contains(assignment.branch_id) || !grants.cover(permissions, assignment.branch_id)
        {
            return invalid("No puedes asignar ese rol en esa sucursal.");
        }
    }
    Ok(())
}

/// Deja exactamente esos roles, sin tocar los que ya estaban.
async fn save_assignments(
    tx: &mut PgConnection,
    user: Uuid,
    assignments: &[AssignmentInput],
) -> Result<(), AppError> {
    let roles: Vec<Uuid> = assignments.iter().map(|a| a.role_id).collect();
    let branches: Vec<Option<Uuid>> = assignments.iter().map(|a| a.branch_id).collect();
    sqlx::query(
        "delete from public.user_roles ur
         where user_id = $1 and not exists (
           select from unnest($2::uuid[], $3::uuid[]) as t (role_id, branch_id)
           where t.role_id = ur.role_id and t.branch_id is not distinct from ur.branch_id)",
    )
    .bind(user)
    .bind(&roles)
    .bind(&branches)
    .execute(&mut *tx)
    .await?;
    // El microsegundo conserva el orden: el primer rol con color es el que se usa.
    sqlx::query(
        "insert into public.user_roles (user_id, role_id, branch_id, created_at)
         select $1, t.role_id, t.branch_id, now() + t.position * interval '1 microsecond'
         from unnest($2::uuid[], $3::uuid[])
              with ordinality as t (role_id, branch_id, position)
         on conflict do nothing",
    )
    .bind(user)
    .bind(&roles)
    .bind(&branches)
    .execute(&mut *tx)
    .await
    .map_err(save_error)?;
    Ok(())
}

async fn close_sessions(tx: &mut PgConnection, user: Uuid) -> Result<(), AppError> {
    sqlx::query("delete from public.sessions where user_id = $1")
        .bind(user)
        .execute(tx)
        .await?;
    Ok(())
}

fn email(value: &str) -> Result<String, AppError> {
    let email = value.trim().to_lowercase();
    let valid = email.len() <= 254
        && !email.chars().any(|c| c.is_whitespace() || c.is_control())
        && email.split_once('@').is_some_and(|(name, domain)| {
            !name.is_empty()
                && !domain.contains('@')
                && domain
                    .split_once('.')
                    .is_some_and(|(host, rest)| !host.is_empty() && !rest.is_empty())
        });
    if !valid {
        return Err(AppError::invalid(
            "email",
            "Escribe un correo válido, como nombre@tienda.com.",
        ));
    }
    Ok(email)
}

fn save_error(error: sqlx::Error) -> AppError {
    match error.as_database_error().and_then(|e| e.constraint()) {
        Some("users_email_key") => AppError::Conflict {
            field: "email",
            message: "Ya existe un usuario con ese correo.",
        },
        Some("user_roles_role_id_fkey" | "user_roles_branch_id_fkey") => {
            AppError::invalid("assignments", "Uno de los roles o sucursales ya no existe.")
        }
        _ => error.into(),
    }
}
