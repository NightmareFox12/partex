use std::{
    env,
    error::Error,
    net::{IpAddr, Ipv4Addr, SocketAddr},
    str::FromStr,
};

use sqlx::postgres::PgConnectOptions;

/// Transaction pooler de Supabase. Reparte las consultas entre conexiones y,
/// con SQLx, llegó a devolver el resultado de otra consulta en las pruebas.
const TRANSACTION_POOLER_PORT: u16 = 6543;

pub struct Config {
    pub database: PgConnectOptions,
    pub address: SocketAddr,
}

impl Config {
    pub fn from_env() -> Result<Self, Box<dyn Error>> {
        let database_url = env::var("DATABASE_URL")
            .map_err(|_| "falta DATABASE_URL: copia .env.example como .env y complétalo")?;
        let database = PgConnectOptions::from_str(&database_url)
            .map_err(|_| "DATABASE_URL no es una URL de Postgres válida")?;
        if database.get_port() == TRANSACTION_POOLER_PORT {
            return Err(
                "DATABASE_URL usa el puerto 6543 (Transaction pooler), que mezcla \
                        resultados con SQLx: usa Session pooler o conexión directa (5432)"
                    .into(),
            );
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
            address: SocketAddr::new(host, port),
        })
    }
}
