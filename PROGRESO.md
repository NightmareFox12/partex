# Progreso de Partex

Qué está hecho, qué sigue y qué falta decidir. El alcance completo está en [PLAN.md](PLAN.md).

**Última actualización:** 28/12/2026
**Etapa actual:** Fase 1 lista: login, sucursales, usuarios y roles funcionan con datos reales. Sigue la Fase 2.

## Siguiente paso

- [ ] Fase 2: catálogo de repuestos (SKU, OEM, marca, equivalencias, compatibilidad y ubicación).
- [ ] Fase 2: tasa BCV automática con histórico y cambio manual.

## Hecho

### Login (`/login`)
- [x] Formulario con labels, `*` en los obligatorios, errores y botón para ver la contraseña.
- [x] **Simular Login** para entrar por rol. Solo aparece en desarrollo y por ahora solo abre Admin.
- [x] 5 fotos que cambian cada 8 s, con pausa. Recuerda la foto y la pausa al recargar.

### Panel admin (`/app`)
- [x] Sidebar colapsable, header y menú de cuenta con cambio de tema y cerrar sesión.
- [x] 4 tarjetas de resumen, 6 gráficas y tabla de repuestos por reponer, con período de 7 o 30 días.
- [x] Arrastrar para ordenar, en dos zonas que no se mezclan. Incluye aviso, ayuda en "?" y restablecer.

### Sucursales y depósitos (`/app/branches`)
- [x] Ver, crear, editar y desactivar, con datos reales. No se borran, para conservar el historial.
- [x] Quien tiene el rol en una sola sucursal solo ve y edita esa. Crear sucursales exige el permiso en todas.
- [x] No aparece con **Simular Login**: esa sesión no existe en la API. Hay que entrar con una cuenta de [CUENTAS.md](CUENTAS.md).

### Usuarios y roles (`/app/users` y `/app/roles`)
- [x] Crear, editar y desactivar usuarios, con uno o varios roles, cada uno en una sucursal o en todas.
- [x] Cambiar la contraseña de otro. Eso o desactivarlo cierra sus sesiones.
- [x] Crear, clonar, editar y eliminar roles, con permisos y color. Vista previa del color en el diálogo.
- [x] El color del rol tiñe el menú, el encabezado y los botones. Con varios roles, manda el primero que tenga color.
- [x] Si cambian un rol, el servidor lo aplica de inmediato y el menú se actualiza al volver a la pestaña.

### Base de datos
- [x] Supabase local en Docker desde el 01/01/2027, solo con la base y Studio. Desde la raíz del repo, con Docker abierto:
  - `npx supabase start` lo enciende y `npx supabase stop` lo apaga sin perder datos.
  - `npx supabase migration up` aplica las migraciones nuevas.
  - `npx supabase db reset` **borra todo** y rehace la base con las migraciones y las cuentas de prueba (`supabase/seed.sql`).
  - Studio (ver las tablas): `http://127.0.0.1:54323`. Postgres: puerto `54322`.
- [x] Migraciones con sucursales, depósitos, usuarios, roles y permisos. Las tablas nacen cerradas para la API pública (RLS sin políticas).
- [x] `.env` ignorado por git.

### API en Rust (`backend/`)
- [x] Servidor con Axum y Tokio. `/` y `/health` dicen si hay conexión con la base de datos.
- [x] Conectada a Supabase local. La URL va en `backend/.env`; el modelo está en `.env.example`.
- [x] Login con contraseñas Argon2id, sesión de 7 días en cookie HttpOnly y bloqueo de 5 minutos tras 5 fallos.
- [x] Comandos para crear usuarios y cambiar contraseñas. Cuentas de prueba en [CUENTAS.md](CUENTAS.md).
- [x] Recarga automática: correr `bacon` dentro de `backend/`.

### Pruebas (`tests/`)
- [x] Una sola carpeta para web, API y base de datos, dividida por módulo. 87 pruebas de login, sesiones, rutas, panel, sucursales, usuarios y roles. Cómo correrlas y dónde va cada una: [tests/README.md](tests/README.md).
- [x] Usan un Postgres temporal en memoria: no tocan Supabase ni Docker.

### General
- [x] Diagrama del sistema al 28/12/2026, hecho con Archify: abrir `docs/diagrams/system/2026-12-28.html` en el navegador.
- [x] Rutas con React Router: `/login`, `/app` y página 404. `/` lleva a `/app` hasta que exista la landing.
- [x] El menú muestra solo las pantallas que permite el rol. Si la sesión termina, vuelve al login.
- [x] Avisos con color (Sonner): éxito, error, información y advertencia.

## Provisional: hay que reemplazarlo

| Qué | Dónde | Se reemplaza con |
|---|---|---|
| Todos los números del panel | `frontend/src/lib/demo-data.ts` | Datos de la API |
| Orden del panel guardado en el navegador | `frontend/src/hooks/use-widget-order.ts` | Preferencia guardada en la cuenta |
| Caso especial del puerto 6543 | `backend/src/config.rs` | Nada: se quita cuando las pruebas dejen de usarlo |

**Sobre el puerto 6543:** se usaba con Supabase en la nube, porque la red de desarrollo corta el 5432. La base local no lo necesita; hoy solo lo usan las pruebas. Con la configuración normal de SQLx mezcló resultados entre consultas en una prueba de carga. Por eso, en este puerto la API usa una sola conexión y no guarda consultas preparadas: así no mezcló ninguna, pero es más lenta y con mucha carga puede dar error. La versión de producción (`--release`) no arranca con él.

La protección de `/app` solo decide qué pantalla se ve. Cada ruta nueva de la API debe exigir la sesión (`CurrentUser`) y revisar el permiso con `user.require(&pool, "modulo.accion")`, que devuelve en qué sucursales vale; la consulta debe filtrar por ellas. Ejemplo: `backend/src/branches.rs`.

## Decisiones tomadas

- **Una empresa por instalación:** el dueño compra un solo VPS, se instala una vez y todas las sucursales entran ahí, cada quien según su rol. Las tablas no llevan `company_id`; sí `branch_id` donde haga falta.
- **Flutter va de último**, después de todas las demás fases.
- **La base de datos se puede cambiar con libertad** durante el desarrollo: borrar, editar y rehacer tablas.
- **El login lo maneja la API en Rust**, con sesiones guardadas en la base de datos en lugar de JWT: así se pueden cerrar al instante.
- **Edge Functions de Supabase permitidas** cuando hagan falta. Anotar aquí cada una que se cree, porque el VPS del cliente tendrá que poder ejecutarla.
- **Se desarrolla contra Supabase local en Docker** (01/01/2027), porque el de la nube se cobra. El proyecto de la nube ya no responde.
- **Quién puede administrar a quién:** nadie puede dar un permiso que no tiene, ni editar a alguien con más permisos, ni cambiar sus propios roles o desactivarse. Así siempre queda un administrador. El rol Admin solo cambia de color.
- **Colores de los roles:** una lista fija que se lee bien en claro y oscuro (`frontend/src/index.css`, `frontend/src/lib/accents.ts` y `backend/src/roles.rs`).
- **Colores:** se usan los del theme de shadcn (`frontend/src/index.css`), sin pintar a mano.
- **Pruebas:** cada módulo nuevo se entrega con las suyas en `tests/<módulo>/`.
- **Diagramas:** uno por archivo en `docs/diagrams/<módulo>/AAAA-MM-DD.html`, con su `.json` para editarlo y la fecha en el título. Cuando un módulo cambia se crea uno nuevo; los anteriores no se tocan, son el histórico.
- **Nombres de carpetas y archivos:** en inglés. El contenido, en español.
- **Commits:** máximo 5 archivos por tanda, con mensajes descriptivos y sin co-autor.
- **Cambios de base de datos:** siempre como archivo nuevo en `supabase/migrations/`; no se edita una migración ya aplicada. Se aplican en local con `npx supabase migration up`; no se pega SQL a mano en Studio.

## Por decidir

- [ ] **Reservas:** cuánto dura el apartado, qué pasa al vencer y cómo evitar reservas falsas.
- [ ] **Tasa BCV:** qué tasa se usa si falla el scraping. Cada venta debería guardar la suya.
- [ ] **Usuario con roles distintos por sucursal:** cómo elige la sucursal activa.
- [ ] **Video demo:** el guion muestra el _picking_ en Flutter, que ahora se hace después del video.

## Antes de publicar

- [ ] No crear las cuentas de prueba en la instalación de un cliente real.
- [ ] Servir la web y la API bajo el mismo dominio y con HTTPS; sin eso, la cookie de sesión no funciona en producción.
- [ ] Quitar el caso especial del puerto 6543, que hoy solo usan las pruebas.
- [ ] Si se usan Edge Functions: definir si el VPS lleva Supabase self-hosted o si se conecta a un proyecto en la nube.
- [ ] Configurar el hosting para que devuelva `index.html` en todas las rutas; si no, recargar en `/app` da 404.
- [ ] Guardar las fotos de Unsplash en el proyecto si la instalación puede quedarse sin internet.
- [ ] Probar en un teléfono real el arrastre del panel.
