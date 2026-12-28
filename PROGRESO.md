# Progreso de Partex

Qué está hecho, qué sigue y qué falta decidir. El alcance completo está en [PLAN.md](PLAN.md).

**Última actualización:** 28/12/2026
**Etapa actual:** Fase 1, solo la parte visual. Todavía no hay base de datos ni API.

## Siguiente paso

- [ ] **Supabase:** revisar qué hay en el proyecto, decidir qué se borra y crear las primeras tablas (sucursales, depósitos, usuarios, roles y permisos).
  - Hace falta: la URL del proyecto y un `.env`. **Antes de crearlo, agregar `.env` al `.gitignore`**, porque hoy no está.

## Hecho

### Login (`/login`)
- [x] Formulario con labels, `*` en los obligatorios, errores y botón para ver la contraseña.
- [x] **Simular Login** para entrar por rol. Solo aparece en desarrollo y por ahora solo abre Admin.
- [x] 5 fotos que cambian cada 8 s, con pausa. Recuerda la foto y la pausa al recargar.

### Panel admin (`/app`)
- [x] Sidebar colapsable, header y menú de cuenta con cambio de tema y cerrar sesión.
- [x] 4 tarjetas de resumen, 6 gráficas y tabla de repuestos por reponer, con período de 7 o 30 días.
- [x] Arrastrar para ordenar, en dos zonas que no se mezclan. Incluye aviso, ayuda en "?" y restablecer.

### General
- [x] Rutas con React Router: `/login`, `/app` y página 404. `/` lleva a `/app` hasta que exista la landing.
- [x] Avisos con color (Sonner): éxito, error, información y advertencia.

## Provisional: hay que reemplazarlo

| Qué | Dónde | Se reemplaza con |
|---|---|---|
| Todos los números del panel | `frontend/src/lib/demo-data.ts` | Datos de la API |
| Sesión simulada | `frontend/src/lib/session.ts` | Login real |
| "Iniciar sesión" solo valida y avisa que no hay servidor | `frontend/src/pages/login.tsx` | Login real |
| Nombre "Administrador" fijo | `frontend/src/components/admin/account-menu.tsx` | Usuario de la sesión |
| Orden del panel guardado en el navegador | `frontend/src/hooks/use-widget-order.ts` | Preferencia guardada en la cuenta |

La protección de `/app` solo decide qué pantalla se ve. La seguridad real la debe poner el servidor.

## Decisiones tomadas

- **Flutter va de último**, después de todas las demás fases.
- **La base de datos se puede cambiar con libertad** durante el desarrollo: borrar, editar y rehacer tablas.
- **Colores:** se usan los del theme de shadcn (`frontend/src/index.css`), sin pintar a mano.
- **Commits sin co-autor.**

## Por decidir

- [ ] **¿SaaS u on-premise?** Si varias empresas comparten la base de datos, casi todas las tablas llevan `company_id`. Conviene decidirlo antes de crear las tablas.
- [ ] **¿Quién maneja el login?** El plan dice JWT desde la API en Rust; Supabase también trae su propio Auth.
- [ ] **Reservas:** cuánto dura el apartado, qué pasa al vencer y cómo evitar reservas falsas.
- [ ] **Tasa BCV:** qué tasa se usa si falla el scraping. Cada venta debería guardar la suya.
- [ ] **Usuario con roles distintos por sucursal:** cómo elige la sucursal activa.
- [ ] **Video demo:** el guion muestra el _picking_ en Flutter, que ahora se hace después del video.

## Antes de publicar

- [ ] Configurar el hosting para que devuelva `index.html` en todas las rutas; si no, recargar en `/app` da 404.
- [ ] Guardar las fotos de Unsplash en el proyecto si la instalación puede quedarse sin internet.
- [ ] Probar en un teléfono real el arrastre del panel.
