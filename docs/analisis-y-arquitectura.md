# Análisis y arquitectura — Sistema de Gestión Integral Royal Barber Club

## 1. Alcance

Aplicación web responsive con dos módulos:

- **Portal público para clientes**: catálogo, registro/inicio de sesión, reservas con pago de adelanto por QR, historial, puntos de fidelidad, valoraciones y perfil.
- **Panel administrativo por roles**: agenda en tiempo real, citas, atenciones (con y sin cita), pagos QR, caja, ventas, clientes, empleados, asistencia, ausencias, comisiones, capacitaciones, catálogo, inventario, reportes, sucursales, configuración y auditoría.

Cubre los requerimientos 1.1 a 1.14 y los no funcionales del acta de conformidad.

## 2. Análisis de brechas del documento de requerimientos

| # | Brecha o ambigüedad detectada | Decisión implementada |
|---|---|---|
| 1 | "Usuarios: solo personal interno" contradice la existencia de clientes | Cuatro roles: ADMINISTRADOR, ENCARGADO, BARBERO y CLIENTE |
| 2 | No se define la relación entre cuenta, empleado y cliente | `Usuario` guarda credenciales y se vincula 1–1 con `Empleado` o `Cliente`; un cliente walk-in puede existir sin cuenta |
| 3 | Comisión "35-40%" sin regla concreta | Parámetros configurables: 50% general, 40% con productos, porcentaje propio opcional por servicio, 10% por venta de productos |
| 4 | El servicio no indica si usa productos | Campo `usaProductos` y `categoria` en `Servicio` |
| 5 | Monto del adelanto no definido | `porcentajeAdelanto` configurable (30% por defecto) |
| 6 | "Reglas de antelación" sin valor | `horasMinimasCancelacion` configurable (3 h). El personal puede modificar fuera de plazo |
| 7 | Política del adelanto ante cancelación o inasistencia | Dentro de plazo queda a favor del cliente; fuera de plazo o "No se presentó" se retiene |
| 8 | Reservas sin pago bloquean la agenda indefinidamente | La cita PENDIENTE expira a los `minutosExpiracionReserva` (60) y se cancela automáticamente |
| 9 | Sin horarios de sucursal ni turnos de barberos | `HorarioSucursal` y `TurnoEmpleado`; sin turnos se usa el horario de la sucursal según el tipo de jornada |
| 10 | Duración de citas con varios servicios | Suma de duraciones; se valida solapamiento con citas, bloqueos, ausencias y turnos |
| 11 | Barbero "opcional" en la reserva | Se asigna el barbero disponible con menos citas ese día |
| 12 | Tarjeta de fidelidad sin reglas | 1 punto por cada Bs 10; cada punto vale Bs 0,50 al canjear; cliente frecuente con 4 visitas en 90 días |
| 13 | Venta de productos no descuenta stock | Cada venta genera un movimiento de inventario SALIDA |
| 14 | Inventario por sucursal con productos globales | `Producto` global + `StockSucursal` + `LoteProducto` para vencimientos (consumo FIFO) |
| 15 | Transferencias entre sucursales no contempladas | Movimiento TRANSFERENCIA (salida en origen y entrada en destino) |
| 16 | Cambios de precio alteran el historial | Precios congelados en `DetalleCita`, `DetalleAtencion` y `DetalleVenta` |
| 17 | Cierre de caja sin apertura ni arqueo | Caja con monto inicial, movimientos, efectivo esperado, contado y diferencia |
| 18 | Pago de comisiones al barbero | Liquidaciones por periodo, marcadas como pagadas |
| 19 | QR dinámico sin pasarela bancaria | QR con monto y referencia única, confirmación manual; interfaz `ProveedorPago` para integrar un banco |
| 20 | Valoración repetida en 1.4 y 1.8 | Una sola entidad `Valoracion`, única por atención |
| 21 | Ley de protección de datos | Consentimiento al registrarse, exportación y eliminación (anonimización) de datos, auditoría, bcrypt, cookies httpOnly |
| 22 | Sin trazabilidad de acciones | Interceptor global de auditoría para POST/PUT/PATCH/DELETE (oculta contraseñas y tokens) |
| 23 | Modo offline parcial | PWA + IndexedDB: atenciones walk-in, ventas y movimientos de caja se encolan y sincronizan de forma idempotente (`idLocal`) |
| 24 | Canal de notificaciones | Correo (SMTP) y notificaciones internas; WhatsApp Business preparado mediante `WhatsappCanal` (se activa con variables de entorno) |
| 25 | "Tiempo real" del calendario | Gateway Socket.IO por sala de sucursal |
| 26 | Capacitaciones duplicadas en 1.3 y 1.12 | Un único módulo; puede bloquear la agenda de los asistentes |
| 27 | Alcance del encargado | ENCARGADO y BARBERO restringidos a su sucursal en el backend |
| 28 | Eliminación de registros con historial | Borrado lógico (`eliminado_en`) |
| 29 | Escalabilidad a nuevas sucursales | Sucursales dinámicas y todo dato operativo referenciado por `sucursalId` |
| 30 | Concurrencia en reservas | Bloqueo consultivo de PostgreSQL por barbero al reservar y reprogramar |
| 31 | Zona horaria y moneda | `America/La_Paz` y bolivianos (BOB) en todo el sistema |

## 3. Arquitectura

```
┌───────────────────────────── Navegador ─────────────────────────────┐
│ React 19 + Vite (PWA)                                               │
│  · React Router · TanStack Query · Zustand · React Hook Form + Zod  │
│  · Tailwind CSS 4 + componentes estilo shadcn/ui · Recharts          │
│  · Dexie (IndexedDB) cola sin conexión · Socket.IO client            │
└───────────────┬───────────────────────────────┬─────────────────────┘
                │ HTTPS /api/v1 (JSON + JWT)    │ WebSocket /agenda
┌───────────────▼───────────────────────────────▼─────────────────────┐
│ NestJS 11 — monolito modular por capas                               │
│  Controlador → Servicio → Repositorio TypeORM                        │
│  Guardias globales: Throttler · JWT · Roles                          │
│  Interceptor de auditoría · Filtro de excepciones · ValidationPipe   │
│  EventEmitter (eventos de dominio) · Tareas programadas (cron)       │
└───────┬───────────────────┬───────────────────┬─────────────────────┘
        │                   │                   │
   PostgreSQL 16       SMTP (Mailpit en      Archivos locales
   (TypeORM +          desarrollo)           /archivos
   migraciones)
```

### Decisiones clave

- **Monolito modular**: un módulo Nest por dominio; los flujos transaccionales (cobro, confirmación de pago, reserva) usan `DataSource.transaction` y los servicios aceptan un `EntityManager` para componerse dentro de la misma transacción.
- **Eventos de dominio** (`cita.creada`, `cita.confirmada`, `inventario.stock-bajo`, …) desacoplan notificaciones y WebSocket de la lógica de negocio.
- **Lógica pura testeable**: cálculo de horarios libres, comisiones y arqueo de caja están aislados en funciones sin dependencias.
- **Seguridad**: JWT de acceso de 15 min + refresco rotativo de 7 días (hash SHA-256 en BD, cookie httpOnly); contraseñas bcrypt (12 rondas); Helmet, CORS restringido, límite de intentos en autenticación; validación estricta con `whitelist` y `forbidNonWhitelisted`.

## 4. Estructura del código

```
backend/src
├── main.ts · app.module.ts
├── configuracion/        opciones de BD, fuente de datos para CLI, validación de entorno
├── base-datos/           entidades registradas, estrategia snake_case, migraciones, semillas
├── comun/                decoradores, guardias, filtros, DTO de paginación, enumeraciones, utilidades
└── modulos/
    ├── autenticacion/    registro, verificación, sesión, refresco, recuperación
    ├── usuarios/  sucursales/  empleados/ (asistencias, ausencias, turnos)
    ├── clientes/ (fidelidad, portal /mi)  catalogo/ (servicios, combos, cotización)
    ├── agenda/ (disponibilidad, bloqueos, gateway)  citas/ (tareas programadas)
    ├── atenciones/ (cobro, valoraciones)  pagos/ (QR)  cajas/  comisiones/
    ├── inventario/ (marcas, productos, stock, lotes)  ventas/  capacitaciones/
    ├── reportes/  notificaciones/ (correo, WhatsApp)  auditoria/
    └── configuracion-negocio/  archivos/  sincronizacion/

frontend/src
├── aplicacion.tsx · main.tsx · rutas/ (enrutador, rutas protegidas por rol)
├── api/                  cliente HTTP con refresco de token, hooks de consulta, socket
├── almacen/              sesión y preferencias (Zustand)
├── offline/              IndexedDB y cola de sincronización
├── disenos/              diseño del portal y del panel administrativo
├── componentes/          ui/ (botón, diálogo, tabla…) y comunes/
└── funcionalidades/      autenticacion, portal, panel, agenda, citas, atenciones, pagos,
                          cajas, ventas, clientes, empleados, comisiones, capacitaciones,
                          catalogo, inventario, reportes, configuracion
```

## 5. Flujos principales

**Reserva en línea**: el cliente elige sucursal → servicios/combos → fecha, barbero y hora (`GET /agenda/disponibilidad`) → `POST /citas` crea la cita PENDIENTE con el adelanto y un QR con referencia única → el encargado verifica el depósito en `PATCH /pagos/:id/confirmar` → la cita pasa a CONFIRMADA, se registra en caja, se notifica al cliente y la agenda se actualiza en vivo.

**Atención y cobro**: el barbero inicia la atención desde la cita o como walk-in → `POST /atenciones/:id/cobrar` descuenta el adelanto, aplica canje de puntos, registra el pago y la venta de productos, descuenta stock, calcula la comisión, acumula puntos y marca la cita como COMPLETADA, todo en una transacción.

**Sin conexión**: si no hay red, la atención walk-in (con su cobro), la venta o el movimiento de caja se guardan en IndexedDB y se envían a `POST /sincronizacion/lote` al recuperar la conexión; el `idLocal` evita duplicados.

## 6. Tareas programadas

| Tarea | Frecuencia |
|---|---|
| Expirar reservas sin pago | cada 5 minutos |
| Recordatorios de cita (24 h y 2 h antes) | cada 10 minutos |
| Sincronizar estado de empleados con ausencias | diario 00:05 |
| Alertas de stock bajo | diario 07:00 |
| Recalcular clientes frecuentes | lunes 03:00 |
