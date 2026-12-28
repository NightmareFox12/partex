use std::{
    env,
    error::Error,
    net::{IpAddr, Ipv4Addr, SocketAddr},
    str::FromStr,
};

use sqlx::postgres::PgConnectOptions;

/// Transaction pooler de Supabase. Cada paso de una consulta puede caer en una
/// conexión distinta: con la configuración normal de SQLx, en las pruebas de
/// carga hubo consultas que recibieron el resultado de otra.
/// TODO: quitar este caso cuando se pueda usar el puerto 5432 (ver PROGRESO.md).
const TRANSACTION_POOLER_PORT: u16 = 6543;

pub struct Config {
    pub database: PgConnectOptions,
    pub max_connections: u32,
    pub address: SocketAddr,
}

impl Config {
    pub fn from_env() -> Result<Self, Box<dyn Error>> {
        let database_url = env::var("DATABASE_URL")
            .map_err(|_| "falta DATABASE_URL: copia .env.example como .env y complétalo")?;
        let mut database = PgConnectOptions::from_str(&database_url)
            .map_err(|_| "DATABASE_URL no es una URL de Postgres válida")?;
        let mut max_connections = 5;
        if database.get_port() == TRANSACTION_POOLER_PORT {
            if !cfg!(debug_assertions) {
                return Err(
                    "el puerto 6543 (Transaction pooler) solo se permite en desarrollo: \
                            usa Session pooler o conexión directa (5432)"
                        .into(),
                );
            }
            // Sin caché no se reutilizan consultas ajenas; puede fallar, no mezclar.
            database = database.statement_cache_capacity(0);
            max_connections = 1;
            tracing::warn!("usando el puerto 6543: solo para desarrollo, puede fallar con carga");
        }

        // Por defecto solo escucha en esta máquina; en el VPS va detrás de un proxy.
        let host = match env::var("API_HOST") {
            Ok(value) => value.parse().map_err(|_| "API_HOST no es una IP válida")?,
            Err(_) => IpAddr::V4(Ipv4Addr::LOCALHOST),
        };
        let port = match env::var("API_PORT") {
            Ok(value) => value
                .parse()
                .map_err(|_| "API_PORT no es un puerto válido")?,
            Err(_) => 3000,
        };

        Ok(Self {
            database,
            max_connections,
            address: SocketAddr::new(host, port),
        })
    }
}
