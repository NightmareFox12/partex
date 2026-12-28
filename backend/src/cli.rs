//! Comandos de administración: `backend create-user` y `backend set-password`.

use std::{
    error::Error,
    io::{self, IsTerminal},
};

use sqlx::{PgPool, types::Uuid};

use crate::password;

const MIN_PASSWORD_CHARS: usize = 10;
const USAGE: &str = "comandos:
  backend create-user <correo> <nombre> <rol>
  backend set-password <correo>";

pub async fn run(args: &[String], pool: &PgPool) -> Result<(), Box<dyn Error>> {
    match args.iter().map(String::as_str).collect::<Vec<_>>()[..] {
        ["create-user", email, name, role] => create_user(pool, email, name, role).await,
        ["set-password", email] => set_password(pool, email).await,
        _ => Err(USAGE.into()),
    }
}

async fn create_user(
    pool: &PgPool,
    email: &str,
    name: &str,
    role: &str,
) -> Result<(), Box<dyn Error>> {
    let email = email.trim().to_lowercase();
    let role_id: Uuid = sqlx::query_scalar("select id from public.roles where name = $1")
        .bind(role)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| format!("no existe el rol \"{role}\""))?;
    let hash = password::hash(&read_password()?).map_err(|error| error.to_string())?;

    // Todo o nada: no quedan usuarios sin rol.
    let mut tx = pool.begin().await?;
    let user_id: Uuid = sqlx::query_scalar(
        "insert into public.users (email, full_name, password_hash)
         values ($1, $2, $3) on conflict (email) do nothing returning id",
    )
    .bind(&email)
    .bind(name)
    .bind(hash)
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(|| format!("ya existe {email}: usa set-password para cambiar su contraseña"))?;
    sqlx::query("insert into public.user_roles (user_id, role_id) values ($1, $2)")
        .bind(user_id)
        .bind(role_id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;

    println!("creado: {email} ({role}, todas las sucursales)");
    Ok(())
}

async fn set_password(pool: &PgPool, email: &str) -> Result<(), Box<dyn Error>> {
    let email = email.trim().to_lowercase();
    let hash = password::hash(&read_password()?).map_err(|error| error.to_string())?;

    let mut tx = pool.begin().await?;
    let user_id: Uuid = sqlx::query_scalar(
        "update public.users set password_hash = $2 where email = $1 returning id",
    )
    .bind(&email)
    .bind(hash)
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(|| format!("no existe {email}"))?;
    // Cambiar la contraseña cierra las sesiones abiertas.
    sqlx::query("delete from public.sessions where user_id = $1")
        .bind(user_id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;

    println!("contraseña cambiada: {email}");
    Ok(())
}

/// Nunca se recibe como argumento: quedaría en el historial de la terminal.
fn read_password() -> Result<String, Box<dyn Error>> {
    let password = if io::stdin().is_terminal() {
        let first = rpassword::prompt_password("Contraseña: ")?;
        if first != rpassword::prompt_password("Repítela: ")? {
            return Err("las contraseñas no coinciden".into());
        }
        first
    } else {
        let mut line = String::new();
        io::stdin().read_line(&mut line)?;
        line.trim_end_matches(['\r', '\n']).to_owned()
    };
    if password.chars().count() < MIN_PASSWORD_CHARS {
        return Err(format!("mínimo {MIN_PASSWORD_CHARS} caracteres").into());
    }
    Ok(password)
}
