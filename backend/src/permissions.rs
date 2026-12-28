use sqlx::{PgPool, types::Uuid};

use crate::{auth::CurrentUser, error::AppError};

/// Dónde vale un permiso. `None` = en todas las sucursales.
///
/// En SQL se usa como `$1::uuid[] is null or branch_id = any($1)`.
pub struct BranchScope(Option<Vec<Uuid>>);

impl BranchScope {
    pub fn ids(&self) -> Option<&[Uuid]> {
        self.0.as_deref()
    }

    /// Para acciones que no pertenecen a una sucursal, como crear otra.
    pub fn require_all(&self) -> Result<(), AppError> {
        match self.0 {
            None => Ok(()),
            Some(_) => Err(AppError::Forbidden),
        }
    }
}

impl CurrentUser {
    /// Falla con 403 si ningún rol del usuario tiene el permiso.
    pub async fn require(
        &self,
        pool: &PgPool,
        permission: &'static str,
    ) -> Result<BranchScope, AppError> {
        let branches: Vec<Option<Uuid>> = sqlx::query_scalar(
            "select ur.branch_id
             from public.user_roles ur
             join public.role_permissions rp on rp.role_id = ur.role_id
             where ur.user_id = $1 and rp.permission_key = $2",
        )
        .bind(self.id)
        .bind(permission)
        .fetch_all(pool)
        .await?;

        if branches.is_empty() {
            return Err(AppError::Forbidden);
        }
        // Un solo rol global alcanza para todas: collect da None.
        Ok(BranchScope(branches.into_iter().collect()))
    }
}
