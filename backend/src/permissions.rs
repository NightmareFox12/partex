use std::collections::HashMap;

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

    /// `None` pregunta si vale en todas las sucursales.
    pub fn contains(&self, branch: Option<Uuid>) -> bool {
        match (&self.0, branch) {
            (None, _) => true,
            (Some(ids), Some(branch)) => ids.contains(&branch),
            (Some(_), None) => false,
        }
    }

    /// Para acciones que no pertenecen a una sucursal, como crear otra.
    pub fn require_all(&self) -> Result<(), AppError> {
        if self.contains(None) {
            Ok(())
        } else {
            Err(AppError::Forbidden)
        }
    }
}

/// Todos los permisos de un usuario y dónde vale cada uno.
pub struct Grants(HashMap<String, BranchScope>);

impl Grants {
    /// Falla con 403 si ningún rol del usuario tiene el permiso.
    pub fn require(&self, permission: &str) -> Result<&BranchScope, AppError> {
        self.0.get(permission).ok_or(AppError::Forbidden)
    }

    /// Si tiene todos esos permisos en esa sucursal (`None` = en todas).
    /// Nadie puede dar, quitar ni administrar permisos que no tiene.
    pub fn cover(&self, permissions: &[String], branch: Option<Uuid>) -> bool {
        permissions
            .iter()
            .all(|p| self.0.get(p).is_some_and(|scope| scope.contains(branch)))
    }
}

impl FromIterator<(String, Option<Uuid>)> for Grants {
    fn from_iter<I: IntoIterator<Item = (String, Option<Uuid>)>>(rows: I) -> Self {
        let mut grants: HashMap<String, BranchScope> = HashMap::new();
        for (permission, branch) in rows {
            let scope = grants
                .entry(permission)
                .or_insert_with(|| BranchScope(Some(Vec::new())));
            match (&mut scope.0, branch) {
                (Some(ids), Some(branch)) => ids.push(branch),
                // Un solo rol global alcanza para todas.
                _ => scope.0 = None,
            }
        }
        Self(grants)
    }
}

impl CurrentUser {
    pub async fn grants(&self, pool: &PgPool) -> Result<Grants, AppError> {
        let rows: Vec<(String, Option<Uuid>)> = sqlx::query_as(
            "select rp.permission_key, ur.branch_id
             from public.user_roles ur
             join public.role_permissions rp on rp.role_id = ur.role_id
             where ur.user_id = $1",
        )
        .bind(self.id)
        .fetch_all(pool)
        .await?;
        Ok(rows.into_iter().collect())
    }

    /// Falla con 403 si ningún rol del usuario tiene el permiso.
    pub async fn require(&self, pool: &PgPool, permission: &str) -> Result<BranchScope, AppError> {
        let mut grants = self.grants(pool).await?;
        grants.0.remove(permission).ok_or(AppError::Forbidden)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_branch_role_never_reaches_other_branches() {
        let (north, south) = (Uuid::from_u128(1), Uuid::from_u128(2));
        let grants: Grants = [
            ("sales.view".to_owned(), Some(north)),
            ("parts.view".to_owned(), Some(north)),
            ("parts.view".to_owned(), None),
        ]
        .into_iter()
        .collect();
        let both = ["sales.view".to_owned(), "parts.view".to_owned()];

        assert!(grants.cover(&both, Some(north)));
        assert!(!grants.cover(&both, Some(south)));
        assert!(!grants.cover(&both, None));
        assert!(grants.cover(&both[1..], None));
        assert!(!grants.cover(&["roles.manage".to_owned()], Some(north)));
    }
}
