use std::{
    env,
    error::Error,
    net::{IpAddr, Ipv4Addr, SocketAddr},
};

pub struct Config {
    pub database_url: String,
    pub address: SocketAddr,
}

impl Config {
    pub fn from_env() -> Result<Self, Box<dyn Error>> {
        let database_url = env::var("DATABASE_URL")
            .map_err(|_| "falta DATABASE_URL: copia .env.example como .env y complétalo")?;

        // Por defecto solo escucha en esta máquina; en el VPS va detrás de un proxy.
        let host = match env::var("HOST") {
            Ok(value) => value.parse().map_err(|_| "HOST no es una IP válida")?,
            Err(_) => IpAddr::V4(Ipv4Addr::LOCALHOST),
        };
        let port = match env::var("PORT") {
            Ok(value) => value.parse().map_err(|_| "PORT no es un puerto válido")?,
            Err(_) => 3000,
        };

        Ok(Self {
            database_url,
            address: SocketAddr::new(host, port),
        })
    }
}
