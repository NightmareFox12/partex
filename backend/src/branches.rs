use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgPool, types::Uuid};

use crate::{auth::CurrentUser, error::AppError};

const VIEW: &str = "branches.view";
const MANAGE: &str = "branches.manage";

#[derive(Serialize, FromRow)]
pub struct Warehouse {
    id: Uuid,
    #[serde(skip)]
    branch_id: Uuid,
    name: String,
    is_active: bool,
}

#[derive(Serialize, FromRow)]
pub struct Branch {
    id: Uuid,
    code: String,
    name: String,
    address: Option<String>,
    phone: Option<String>,
    is_active: bool,
    #[sqlx(skip)]
    warehouses: Vec<Warehouse>,
}

#[derive(Serialize)]
pub struct Created {
    id: Uuid,
}

#[derive(Deserialize)]
pub struct BranchInput {
    code: String,
    name: String,
    address: Option<String>,
    phone: Option<String>,
    #[serde(default = "active")]
    is_active: bool,
}

#[derive(Deserialize)]
pub struct WarehouseInput {
    name: String,
    #[serde(default = "active")]
    is_active: bool,
}

fn active() -> bool {
    true
}

pub async fn list(
    State(pool): State<PgPool>,
    user: CurrentUser,
) -> Result<Json<Vec<Branch>>, AppError> {
    let scope = user.require(&pool, VIEW).await?;
    let mut branches: Vec<Branch> = sqlx::query_as(
        "select id, code, name, address, phone, is_active
         from public.branches
         where $1::uuid[] is null or id = any($1)
         order by is_active desc, lower(name)",
    )
    .bind(scope.ids())
    .fetch_all(&pool)
    .await?;
    let warehouses: Vec<Warehouse> = sqlx::query_as(
        "select id, branch_id, name, is_active
         from public.warehouses
         where $1::uuid[] is null or branch_id = any($1)
         order by is_active desc, lower(name)",
    )
    .bind(scope.ids())
    .fetch_all(&pool)
    .await?;

    for warehouse in warehouses {
        if let Some(branch) = branches.iter_mut().find(|b| b.id == warehouse.branch_id) {
            branch.warehouses.push(warehouse);
        }
    }
    Ok(Json(branches))
}

pub async fn create(
    State(pool): State<PgPool>,
    user: CurrentUser,
    Json(input): Json<BranchInput>,
) -> Result<(StatusCode, Json<Created>), AppError> {
    user.require(&pool, MANAGE).await?.require_all()?;
    let id = sqlx::query_scalar(
        "insert into public.branches (code, name, address, phone, is_active)
         values ($1, $2, $3, $4, $5) returning id",
    )
    .bind(code(&input.code)?)
    .bind(required("name", &input.name, 80)?)
    .bind(optional("address", input.address.as_deref(), 200)?)
    .bind(optional("phone", input.phone.as_deref(), 30)?)
    .bind(input.is_active)
    .fetch_one(&pool)
    .await
    .map_err(save_error)?;
    Ok((StatusCode::CREATED, Json(Created { id })))
}

/// Una sucursal ajena responde 404, igual que una que no existe.
pub async fn update(
    State(pool): State<PgPool>,
    user: CurrentUser,
    Path(id): Path<Uuid>,
    Json(input): Json<BranchInput>,
) -> Result<StatusCode, AppError> {
    let scope = user.require(&pool, MANAGE).await?;
    let result = sqlx::query(
        "update public.branches
         set code = $3, name = $4, address = $5, phone = $6, is_active = $7
         where id = $2 and ($1::uuid[] is null or id = any($1))",
    )
    .bind(scope.ids())
    .bind(id)
    .bind(code(&input.code)?)
    .bind(required("name", &input.name, 80)?)
    .bind(optional("address", input.address.as_deref(), 200)?)
    .bind(optional("phone", input.phone.as_deref(), 30)?)
    .bind(input.is_active)
    .execute(&pool)
    .await
    .map_err(save_error)?;
    found(result.rows_affected())
}

pub async fn create_warehouse(
    State(pool): State<PgPool>,
    user: CurrentUser,
    Path(branch_id): Path<Uuid>,
    Json(input): Json<WarehouseInput>,
) -> Result<(StatusCode, Json<Created>), AppError> {
    let scope = user.require(&pool, MANAGE).await?;
    let id: Option<Uuid> = sqlx::query_scalar(
        "insert into public.warehouses (branch_id, name, is_active)
         select id, $3, $4 from public.branches
         where id = $2 and ($1::uuid[] is null or id = any($1))
         returning id",
    )
    .bind(scope.ids())
    .bind(branch_id)
    .bind(required("name", &input.name, 80)?)
    .bind(input.is_active)
    .fetch_optional(&pool)
    .await
    .map_err(save_error)?;
    let id = id.ok_or(AppError::NotFound)?;
    Ok((StatusCode::CREATED, Json(Created { id })))
}

pub async fn update_warehouse(
    State(pool): State<PgPool>,
    user: CurrentUser,
    Path(id): Path<Uuid>,
    Json(input): Json<WarehouseInput>,
) -> Result<StatusCode, AppError> {
    let scope = user.require(&pool, MANAGE).await?;
    let result = sqlx::query(
        "update public.warehouses set name = $3, is_active = $4
         where id = $2 and ($1::uuid[] is null or branch_id = any($1))",
    )
    .bind(scope.ids())
    .bind(id)
    .bind(required("name", &input.name, 80)?)
    .bind(input.is_active)
    .execute(&pool)
    .await
    .map_err(save_error)?;
    found(result.rows_affected())
}

fn found(rows: u64) -> Result<StatusCode, AppError> {
    match rows {
        0 => Err(AppError::NotFound),
        _ => Ok(StatusCode::NO_CONTENT),
    }
}

fn code(value: &str) -> Result<String, AppError> {
    let code = value.trim().to_uppercase();
    let valid = (2..=10).contains(&code.len())
        && code
            .bytes()
            .all(|b| b.is_ascii_uppercase() || b.is_ascii_digit() || b == b'-');
    if !valid {
        return Err(AppError::invalid(
            "code",
            "Usa de 2 a 10 letras sin acentos, números o guiones.",
        ));
    }
    Ok(code)
}

fn required(field: &'static str, value: &str, max: usize) -> Result<String, AppError> {
    optional(field, Some(value), max)?
        .ok_or_else(|| AppError::invalid(field, "Este campo es obligatorio."))
}

/// Un texto en blanco se guarda como null.
fn optional(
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

fn save_error(error: sqlx::Error) -> AppError {
    let constraint = error.as_database_error().and_then(|e| e.constraint());
    let (field, message) = match constraint {
        Some("branches_code_key") => ("code", "Ya existe una sucursal con ese código."),
        Some("branches_name_key") => ("name", "Ya existe una sucursal con ese nombre."),
        Some("warehouses_branch_id_name_key") => {
            ("name", "Esta sucursal ya tiene un depósito con ese nombre.")
        }
        _ => return error.into(),
    };
    AppError::Conflict { field, message }
}
