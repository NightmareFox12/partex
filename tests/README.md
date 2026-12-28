# Pruebas de Partex

Todas las pruebas de la web, la API y la base de datos viven aquí, divididas por módulo.

```
tests/
├── auth/         Login y sesiones
├── branches/     Sucursales y depósitos
├── dashboard/    Panel admin
├── database/     Permisos, roles y seguridad de las tablas
├── navigation/   Rutas, accesos y 404
├── roles/        Roles, permisos y color
├── users/        Usuarios y quién puede administrarlos
└── support/      Lo que comparten las pruebas (no contiene pruebas)
```

Se divide por módulo y no por fase porque una fase termina, pero el inventario o las ventas se siguen tocando siempre.

## Cómo correrlas

La primera vez, instala las dependencias en `frontend/` y en `tests/` con `pnpm install`. Hace falta tener Microsoft Edge.

La API debe estar compilada con los últimos cambios: deja `bacon` abierto en `backend/`. Si está vieja, las pruebas se detienen y lo avisan.

Desde `tests/`:

| Comando | Qué hace |
|---|---|
| `pnpm test` | Corre todas |
| `pnpm test auth` | Corre un solo módulo |
| `pnpm test .api.` | Corre un solo tipo (`.api.`, `.web.` o `.db.`) |
| `pnpm test:ui` | Abre la interfaz para verlas paso a paso |
| `pnpm report` | Abre el reporte de la última corrida |

No tocan Supabase ni usan Docker. Cada corrida crea un Postgres temporal en memoria con las migraciones de `supabase/migrations/` y levanta su propia API y su propia web en otros puertos.

## Dónde va una prueba nueva

1. En la carpeta de su módulo. Si el módulo no existe, crea la carpeta: `inventory/`, `sales/`, `reservations/`...
2. Con el nombre `<qué prueba>.<tipo>.spec.ts`:

| Tipo | Prueba | Ejemplo |
|---|---|---|
| `api` | La API en Rust, por HTTP | `auth/login.api.spec.ts` |
| `web` | La aplicación en el navegador | `auth/login.web.spec.ts` |
| `db` | Las reglas de la base de datos | `database/roles.db.spec.ts` |

Para no terminar con cientos de pruebas repetidas:

- Cada regla se prueba una vez, en el tipo más rápido que la cubra: `db`, luego `api` y por último `web`.
- Las pruebas `web` son para lo que hace el usuario, no para repetir cada validación de la API.
- Un error corregido lleva su prueba en el módulo donde ocurrió.

Las cuentas de prueba están en `support/config.ts` y solo existen durante la corrida. No son las de `CUENTAS.md`.

## La excepción: Rust

Las pruebas de funciones internas de la API van junto a su código, en `backend/src/`, porque desde afuera no se puede llamar a funciones privadas. Se corren con `cargo test` en `backend/`.
