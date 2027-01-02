# Cuentas de prueba

Cuentas falsas para desarrollar y presentar el MVP. Están en la base local y vuelven a crearse con `npx supabase db reset` (`supabase/seed.sql`). Si cambias una aquí, cámbiala también allá.

| Rol | Correo | Contraseña | Qué ve al entrar |
|---|---|---|---|
| Admin | `admin@partex.test` | `PartexAdmin2027` | Panel completo |
| Cajero | `cajero@partex.test` | `PartexCajero2027` | Aviso: pantalla pendiente |
| Almacenista | `almacen@partex.test` | `PartexAlmacen2027` | Aviso: pantalla pendiente |
| Mostrador | `mostrador@partex.test` | `PartexMostrador2027` | Aviso: pantalla pendiente |

Todas valen para todas las sucursales.

> **Antes de instalar el sistema a un cliente real:** no crear estas cuentas allí, o borrarlas.

## Crear otra cuenta o cambiar una contraseña

Dentro de `backend/`. La contraseña se escribe en la terminal y debe tener mínimo 10 caracteres.

```
cargo run -- create-user correo@ejemplo.com "Nombre Apellido" Cajero
cargo run -- set-password correo@ejemplo.com
```

Si `bacon` está abierto, usar `target\debug\backend.exe` en lugar de `cargo run --`.

Tras 5 intentos fallidos, el correo se bloquea 5 minutos. Reiniciar la API lo desbloquea.
