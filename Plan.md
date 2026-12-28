# Proyecto: ERP Multi-Sucursal + Catálogo de Reserva para Repuestos Automotrices (SaaS / On-Premise)

## 1. Arquitectura y Stack Tecnológico

- **Frontend Web:** React + Vite + TypeScript + shadcn/ui + TanStack Query.
  - **Rutas Públicas (Sin Login):**
    - `/tienda` (o catálogo público): Buscador profesional de repuestos por vehículo/OEM/SKU sin registro obligatorio.
    - `/` (Landing Page): **NO CONSTRUIR AHORA.** Se desarrollará al final, una vez que todas las bases del ERP, Catálogo y API estén montadas y probadas.
  - **Un solo Login y una sola App Interna (`/login` -> `/app`):** No dividir en "panel admin" vs "panel usuario". El sidebar, las rutas y los botones se renderizan dinámicamente según los permisos atómicos (`modulo.accion`) del rol del usuario.
- **Backend API:** Rust (Axum + SQLx + Tokio).
  - Un solo binario que levanta la API HTTP, el cron de scraping BCV y el Bot de Telegram (`teloxide`) en paralelo.
  - Despliegue sencillo de un solo comando en Linux.
- **Base de Datos Servidor:** PostgreSQL (compatible con Supabase o Postgres local en VPS).
  - Obligatorio usar `NUMERIC` para montos monetarios y cantidades (prohibido `FLOAT`).
  - Transacciones estrictas (`ACID`) en ventas, traslados y ajustes de inventario.
- **App Móvil (Offline-First):** Flutter + Drift (SQLite) para Android e iOS.
  - Sincronización bidireccional contra la API en Rust.
- **Bot Interno:** Telegram (`teloxide`) para alertas gerenciales, notificaciones de nuevas reservas web, consultas rápidas (`/stock`, `/ventas`, `/tasa`) y aprobaciones con botones inline.
- **Contacto con Clientes:** Botón "Confirmar por WhatsApp" usando enlaces `wa.me/` con reserva/presupuesto pre-armado (sin Meta Cloud API para el MVP).

## 2. Reglas de Negocio Clave (Repuestos Multi-Sucursal)

1. **Multi-Sucursal y Multi-Depósito:** Cada sucursal puede tener múltiples depósitos (ej. _Mostrador_ vs _Almacén / Estantería_). Incluir ubicación física (`pasillo`, `estante`, `gaveta`) para ubicar piezas rápido.
2. **Compatibilidad Vehicular y Códigos:**
   - Todo repuesto debe soportar **SKU interno**, **código OEM / número de parte**, **equivalencias/reemplazos**, **marca** (ej. Bosch, Denso, Toyota Genuine) y **compatibilidad** (`marca`, `modelo`, `año desde/hasta`, `motor`).
3. **Unidades de Venta / Kits:** Un repuesto puede comprarse o venderse por unidad, par, juego (ej. juego de pastillas, kit de tiempo) o litro/caja (aceites y fluidos) descontando la cantidad exacta del inventario.
4. **Multi-Moneda Indexada (USD / EUR BCV):**
   - Costos base y precios de referencia en moneda dura.
   - Scraping diario automático al BCV para **Dólar BCV** y **Euro BCV**, con histórico y opción de override manual.
   - Cierres de caja y pagos mixtos (efectivo $, efectivo Bs, pago móvil, punto, transferencia, Zelle).
5. **Auditoría Total:** Todo movimiento de inventario, anulación, descuento o ajuste debe registrar `user_id`, `branch_id`, `timestamp` y motivo.
6. **RBAC Dinámico con Color Opcional:**
   - Permisos atómicos (`module.action`), nunca roles quemados en código (`if role == 'admin'`).
   - Asignación de rol **por sucursal** (`user_roles` con `branch_id` nullable si es global).
   - Columna opcional `theme_color` (o `accent_color`) en la tabla `roles` para cambiar dinámicamente el Sidebar, Header y acentos de la interfaz según el rol activo (Admin, Cajero, Almacenista, Mostrador).
7. **Seguridad del Catálogo Público:**
   - Solo repuestos con `is_public = true` se exponen en el catálogo.
   - Nunca exponer `cost_price`, márgenes, proveedores ni datos internos en los endpoints públicos.

---

## Roadmap de Construcción por Fases

#### Fase 1: Cimientos + Roles Dinámicos (El "SaaS Look")

- [ ] Esquema SQL en PostgreSQL (sucursales, depósitos, usuarios, RBAC).
  - Incluir columna opcional `theme_color` (ej. hex o preset tipo `slate`, `blue`, `emerald`, `amber`, `rose`) en la tabla `roles`.
- [ ] API en Rust (Axum + SQLx) con JWT y extractor de permisos `RequirePermission(...)`.
  - Devolver el `theme_color` del rol activo en el payload de sesión.
- [ ] Login único en React + shadcn/ui + **Diálogo de creación/clonación de roles**.
  - Selector de **color opcional** en el diálogo de roles (con vista previa en vivo).
  - Aplicar dinámicamente el color del rol al **Sidebar, Header y acentos** (vía variables CSS) para que el equipo identifique al instante qué perfil está activo sin leer el nombre del rol.
- _Meta:_ Entrar, crear un rol "Mostrador" o "Almacenista" con su propio color, quitarle permisos y ver cómo el menú lateral y el color de la interfaz cambian solos.

#### Fase 2: El Corazón de Repuestos (Inventario, Compatibilidad y BCV)

- [ ] **Motor de Tasas de Cambio (BCV Automático + Histórico):**
  - Tarea programada en Rust (Tokio) que hace **scraping diario al BCV** para obtener la tasa **USD BCV** y la tasa **EUR BCV**.
  - Guardar el histórico diario en PostgreSQL (`currency_rates`).
  - Permitir elegir en configuración la **tasa de referencia principal** (`USD_BCV` o `EUR_BCV`), más opción de **override manual**.
- [ ] **Catálogo de Repuestos Avanzado:** SKU, código OEM / número de parte, marca, equivalencias, ubicación física (`pasillo/estante`), compatibilidad (`marca/modelo/año/motor`), kits/juegos y flag `is_public`.
- [ ] Multi-depósito (Mostrador vs. Almacén) y traslados entre sucursales con kardex/auditoría.
- _Meta:_ Buscar "Corolla 2012" o un código OEM y ver al instante qué piezas son compatibles, en qué estante están y su precio en Bs según la tasa BCV (Dólar o Euro) del día.

#### Fase 3: Dinero Real (Caja / POS, Tickets y Balances)

- [ ] **Caja / Punto de Venta (POS):** pantalla rápida para cobrar en mostrador escaneando piezas o jalando una reserva web (`#RES-XXXX`), mostrando el total en USD/EUR y Bs, con soporte para **pagos mixtos** (efectivo $, Bs, pago móvil, punto, Zelle).
- [ ] **Tickets / Notas de Entrega (No Fiscales):** impresión térmica (58mm/80mm) y PDF con leyenda **"DOCUMENTO NO FISCAL"** para control interno y despacho (compatible con flujos donde la factura fiscal se emite aparte en máquina fiscal o imprenta digital).
- [ ] **Cierre de caja:** cuadre final del día por cada método de pago y registro de diferencias.
- [ ] **Cuentas por cobrar (créditos)** a talleres/flotas y **cuentas por pagar** a proveedores/importadores.
- [ ] **Balances y auditoría:** utilidad bruta por pieza/marca/sucursal, y registro de quién anuló una venta o aplicó un descuento.
- _Meta:_ Hacer una venta real en caja con pago mixto, imprimir la nota de entrega térmica, descontar del inventario, sumar al cierre de caja y calcular la ganancia.

#### Fase 4: El Anzuelo Comercial (Catálogo Público + Reserva en Tienda + Telegram/WhatsApp)

- [ ] **Catálogo público `/tienda` sin registro:** buscador por **nombre, código OEM o modelo de carro**, precios en vivo USD/Bs según tasa BCV/Euro configurada, y disponibilidad real por sucursal (_En stock / Pocas unidades / Agotado_).
- [ ] **Lista / Carrito de Reserva (sin delivery ni pasarela de pago):** el cliente o mecánico aparta sus repuestos, deja Nombre + Teléfono + Sucursal de retiro y genera un código **`#RES-XXXX`** (apartado temporal para que no vendan la pieza mientras va en camino).
- [ ] **Bot de Telegram (`teloxide`):** alerta al instante a los vendedores de esa sucursal con botones inline `[Confirmar Stock]` / `[Ver detalle]`.
- [ ] **Botón `wa.me/`:** abre WhatsApp con el resumen del código `#RES-XXXX` por si el cliente quiere enviar foto de la muestra o confirmar medidas antes de pasar a retirar.
- _Meta:_ Un mecánico busca una pastilla de freno en `/tienda`, la reserva sin crear cuenta, Telegram avisa a la tienda y al llegar solo dice su código en caja.

#### Fase 5: El Cierre Comercial (Landing Page + Video Demo)

- [ ] Landing Page (`/`) mostrando capturas reales y el video demo.
- [ ] Guion corto del video usando la historia de **"Una reserva de repuesto en 60 segundos"** (Cliente busca por carro/OEM en `/tienda` → Reserva `#RES-XXXX` → Alerta en Telegram → _Picking_ en Flutter → Cliente llega, paga en Caja/POS y sale su ticket), incluyendo un corte rápido con los **distintos colores por rol** y la actualización automática de **tasa Dólar/Euro BCV**.

#### Fase 6: La Estrella Móvil (Flutter Offline-First)

> **Se deja de último:** no empezar Flutter hasta terminar todas las fases anteriores.

- [ ] Drift (SQLite) para catálogo local y sincronización con Rust.
- [ ] Modo Almacenista: escáner de código de barras con cámara para recepción de proveedores, conteos cíclicos y _picking_ de Reservas Web (`#RES-XXXX`) guiado por pasillo/estante.
- [ ] Modo Mostrador / Piso (consulta de compatibilidad, precio y stock en otras sucursales) y Modo Gerencia.
- _Meta:_ Grabar un video real escaneando la caja de un repuesto con la cámara del teléfono y viendo cómo se actualiza la pantalla de la PC al segundo.
