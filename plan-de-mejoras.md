# Plan de Implementación y Mejoras — Royal Barber Club

Este documento detalla el plan técnico completo para cubrir todos los requisitos funcionales, de seguridad, datos de prueba, rediseño de interfaz e infraestructura (Docker y Kubernetes) **antes del despliegue en la nube (Vercel + Neon)**.

---

## Resumen de alcance y orden de ejecución

| Fase | Área | Requisitos cubiertos | Estado previo |
|---|---|---|---|
| **Fase 1** | Seguridad y autenticación | Puntos **9**, **10** (CAPTCHA) y **11** (3 intentos) | Parcial |
| **Fase 2** | Exportación de reportes en PDF | Punto **7** (alerta detectada en auditoría) | Faltante |
| **Fase 3** | Semillas masivas de datos reales | Mínimo **30+ registros** por flujo comercial | Muy básico |
| **Fase 4** | Rediseño UI moderno y minimalista | Paleta sin verde, bordes suaves, fotos a color, modales y vistas por rol | Cuadrado / verde / B&N |
| **Fase 5** | Contenerización completa con Docker | Punto **18** (backend + frontend + DB + Mailpit) | Solo BD y Mailpit |
| **Fase 6** | Manifiestos de Kubernetes | Punto **19** (`k8s/` + guía de ejecución) | Faltante |
| **Fase 7** | Verificación previa al despliegue | Puntos **16** y **17** (preparación para GitHub, Vercel y Neon) | Pendiente |

> **Nota adicional sobre el punto 13 (Log de acceso)**: Si se desea cumplir al 100% con el registro explícito de eventos `ingreso`/`salida` con usuario resuelto y navegador (`User-Agent`), se recomienda incluirlo junto con la **Fase 1** modificando `auditoria.entidad.ts`, `auditoria.interceptor.ts` y `auditoria.tsx` (actualmente `iniciar-sesion` y `cerrar-sesion` quedan como `"Anónimo"` y no guardan `User-Agent`).

---

## Fase 1 — Seguridad y Autenticación (Puntos 9, 10 y 11)

### 1.1 Medidor de fortaleza de contraseña (`débil` / `intermedia` / `fuerte`) — Punto 9

**Objetivo**: Evaluar dinámicamente la contraseña al registrarse (y al restablecer/cambiar contraseña) mostrando un nivel claro (`Débil`, `Intermedia`, `Fuerte`) mientras se mantiene la encriptación con `bcryptjs` (`RONDAS_HASH = 12` en `backend/src/modulos/usuarios/usuarios.servicio.ts`).

- **Criterios de evaluación**:
  - **Débil**: menos de 8 caracteres, o solo letras, o solo números, o secuencias triviales (`12345678`, `aaaaaaaa`). No permite enviar si no cumple el mínimo.
  - **Intermedia**: 8+ caracteres cumpliendo letras y números (regla mínima actual de `PATRON_CONTRASENA` en `backend/src/modulos/autenticacion/dto/autenticacion.dto.ts` y `frontend/src/funcionalidades/autenticacion/esquemas.ts`).
  - **Fuerte**: 10+ caracteres combinando **mayúsculas**, **minúsculas**, **números** y al menos un **carácter especial** (`!@#$%^&*._-`).
- **Archivos a crear / modificar**:
  - `frontend/src/funcionalidades/autenticacion/componentes/indicador-fortaleza.tsx` *(nuevo)*: función pura `evaluarFortalezaContrasena(valor)` + barra segmentada de 3 niveles con color semántico, etiqueta (`Débil`, `Intermedia`, `Fuerte`) y lista de requisitos cumplidos/pendientes.
  - `frontend/src/funcionalidades/autenticacion/paginas/registro.tsx`: conectar `watch('contrasena')` con `<IndicadorFortaleza />` debajo del campo de contraseña.
  - `frontend/src/funcionalidades/autenticacion/paginas/recuperacion.tsx` (`PaginaRestablecerContrasena`) y `frontend/src/funcionalidades/autenticacion/formulario-cambio-contrasena.tsx`: integrar el mismo indicador para consistencia.
  - `frontend/src/funcionalidades/autenticacion/esquemas.test.ts`: pruebas unitarias para `evaluarFortalezaContrasena` (débil, intermedia, fuerte).

---

### 1.2 Límite estricto de 3 intentos fallidos y bloqueo temporal — Punto 11

**Objetivo**: Restringir el login a un máximo de **3 intentos fallidos consecutivos** por cuenta; al 3.º fallo, bloquear temporalmente el acceso (por ejemplo, **5 minutos**, configurable por variable de entorno) y permitir reintentar automáticamente al expirar el tiempo.

- **Cambios en Base de Datos y Entidad**:
  - `backend/src/modulos/usuarios/entidades/usuario.entidad.ts`: agregar:
    - `intentosFallidos: number` (`@Column({ type: 'int', default: 0 })`)
    - `bloqueadoHasta: Date | null` (`@Column({ type: 'timestamptz', nullable: true })`)
  - Generar nueva migración TypeORM (`npm run migracion:generar` → `AgregarBloqueoIntentosUsuario`) para no alterar la migración inicial ya ejecutada.
  - `backend/src/modulos/usuarios/usuarios.servicio.ts`: añadir métodos auxiliares `registrarIntentoFallido(usuarioId, maxIntentos, minutosBloqueo)` y `reiniciarIntentos(usuarioId)` (además de permitir que `cambiarEstado` o un endpoint admin desbloquee manualmente si hace falta).
- **Cambios en Lógica de Autenticación**:
  - `backend/src/modulos/autenticacion/autenticacion.servicio.ts`:
    - Leer `MAX_INTENTOS_LOGIN` (default `3`) y `MINUTOS_BLOQUEO_LOGIN` (default `5`) desde `ConfigService`.
    - En `iniciarSesion(dto)`:
      1. Si el usuario existe y `usuario.bloqueadoHasta && usuario.bloqueadoHasta > new Date()`, calcular segundos/minutos restantes y lanzar `HttpException` con código `423` (Locked) o `403` con mensaje explícito y campo `bloqueadoHasta` / `segundosRestantes`.
      2. Si la contraseña falla: incrementar `intentosFallidos`. Si alcanza `3`, fijar `bloqueadoHasta = ahora + MINUTOS_BLOQUEO_LOGIN * 60_000` y responder indicando que la cuenta fue bloqueada temporalmente por `N` minutos. Si es intento 1 o 2, indicar cuántos intentos quedan (`"Credenciales incorrectas. Te quedan X intento(s)"`).
      3. Si la contraseña acierta (y no está bloqueado ni inactivo): reiniciar `intentosFallidos = 0` y `bloqueadoHasta = null`.
  - `backend/src/modulos/autenticacion/autenticacion.controlador.ts`:
    - Ajustar `@Throttle` en `iniciar-sesion` de `5` a `15` peticiones/minuto por IP para que no tape los mensajes de 1.º, 2.º y 3.º intento fallido antes de activar el bloqueo real de la cuenta.
  - `backend/.env.example` y `README.md`: documentar `MAX_INTENTOS_LOGIN=3` y `MINUTOS_BLOQUEO_LOGIN=5`.
- **Cambios en Frontend**:
  - `frontend/src/funcionalidades/autenticacion/paginas/iniciar-sesion.tsx`:
    - Mostrar aviso visual claro cuando queden pocos intentos.
    - Cuando el backend devuelva bloqueo temporal (`423` / `bloqueadoHasta`), mostrar un banner con **cuenta regresiva en vivo** (`Reintenta en MM:SS`) deshabilitando temporalmente el botón de envío hasta que el contador llegue a `00:00`.
  - `frontend/src/funcionalidades/configuracion/paginas/configuracion.tsx` (`PestanaUsuarios`): mostrar si un usuario está bloqueado temporalmente por intentos fallidos.

---

### 1.3 CAPTCHA en inicio de sesión (y registro) — Punto 10

**Objetivo**: Exigir validación CAPTCHA antes de iniciar sesión en `/iniciar-sesion` (y opcionalmente en `/registro`), verificada obligatoriamente en el servidor.

- **Estrategia recomendada (100% funcional en local, Docker, Kubernetes y presentación sin depender de internet ni claves externas, con opción a Turnstile/reCAPTCHA en producción)**:
  - Implementar un **CAPTCHA SVG autocontenido en NestJS** (`CaptchaServicio`):
    - `GET /api/v1/autenticacion/captcha` (`@Publico()`) genera un código alfanumérico corto (5–6 caracteres sin ambigüedades como `0/O`, `1/I/l`) o una operación visual simple, lo renderiza en una imagen **SVG** con líneas de ruido/distorsión y devuelve `{ captchaId, imagenSvg }`.
    - Almacena el hash de la respuesta en memoria (o `Map` con limpieza automática por TTL de 5 minutos) y **lo consume en un solo uso** al validarlo (evita reutilización de respuestas).
    - *(Opcional en `ENTORNO=prueba`)*: aceptar un bypass controlado o usar `GET /autenticacion/captcha` dentro de `flujo-reserva.e2e-spec.ts` para mantener las pruebas E2E verdes.
- **Archivos a crear / modificar**:
  - `backend/src/modulos/autenticacion/captcha.servicio.ts` *(nuevo)*: generación SVG + validación de un solo uso + expiración.
  - `backend/src/modulos/autenticacion/autenticacion.module.ts`: registrar `CaptchaServicio`.
  - `backend/src/modulos/autenticacion/autenticacion.controlador.ts`: agregar `@Publico() @Get('captcha')` y documentarlo en Swagger.
  - `backend/src/modulos/autenticacion/dto/autenticacion.dto.ts`: agregar `captchaId` y `captchaRespuesta` (`@IsString() @IsNotEmpty()`) en `IniciarSesionDto` (y `RegistroDto` si se habilita también en registro).
  - `backend/src/modulos/autenticacion/autenticacion.servicio.ts`: validar el CAPTCHA al inicio de `iniciarSesion` **antes** de verificar credenciales (así un fallo de CAPTCHA no consume los 3 intentos de contraseña injustamente).
  - `frontend/src/funcionalidades/autenticacion/componentes/campo-captcha.tsx` *(nuevo)*: recuadro visual con el SVG del backend, botón **Refrescar código**, input de verificación y recarga automática cuando el formulario recibe un error.
  - `frontend/src/funcionalidades/autenticacion/paginas/iniciar-sesion.tsx`, `registro.tsx` y `esquemas.ts`: integrar `CampoCaptcha` y enviar `{ captchaId, captchaRespuesta }`.

---

## Fase 2 — Reportes en PDF (Alerta Punto 7)

**Situación actual**: `backend/src/modulos/reportes/reportes.controlador.ts` y `frontend/src/funcionalidades/reportes/paginas/reportes.tsx` únicamente permiten formato `json` y descarga `csv`. No existe generación de PDF en el proyecto.

- **Implementación en Backend**:
  - Instalar dependencia ligera y sin navegador headless (ideal para Docker y K8s): `pdfkit` y `@types/pdfkit` en `backend/`.
  - `backend/src/modulos/reportes/dto/reporte.dto.ts`: ampliar `formato` a `@IsIn(['json', 'csv', 'pdf'])`.
  - `backend/src/modulos/reportes/generador-pdf.servicio.ts` *(nuevo)*:
    - Encabezado institucional (**Royal Barber Club** — Senkata / Villa Adela, sucursal filtrada, rango `desde`–`hasta`, fecha/hora de generación en `America/La_Paz`).
    - Tarjetas de resumen (totales en `Bs`, porcentajes o métricas clave según el reporte).
    - Tabla paginada automáticamente con columnas alineadas y totales al pie.
    - Soporte para los 6 reportes existentes:
      1. `ingresos` (ingresos por periodo + desglose por sucursal y método Efectivo/QR)
      2. `productividad-barberos`
      3. `servicios-populares`
      4. `ocupacion`
      5. `clientes-nuevos-recurrentes`
      6. `movimiento-inventario`
    - Endpoint adicional `GET /api/v1/reportes/ejecutivo` (`formato=pdf`) que genere un **Informe Ejecutivo Consolidado** combinando KPIs, ingresos y productividad en un solo PDF listo para mostrar en la defensa.
  - `backend/src/modulos/reportes/reportes.controlador.ts`: en `responder(...)`, cuando `filtro.formato === 'pdf'`, enviar `Content-Type: application/pdf` y `Content-Disposition: inline; filename="..."` (o `attachment` vía query/botón).
- **Implementación en Frontend**:
  - `frontend/src/funcionalidades/reportes/paginas/reportes.tsx`:
    - Agregar botón **PDF** junto al botón **CSV** en `TarjetaGrafico`.
    - Agregar botón **"Reporte Ejecutivo PDF"** en el encabezado de `/panel/reportes`.
    - Agregar **Modal de Vista Previa PDF** (`Dialogo`) que renderice el PDF recibido en un `<iframe>` (Blob URL) con botón directo de **Descargar PDF**, para poder visualizarlo en pantalla durante la presentación sin salir de la aplicación.

---

## Fase 3 — Expansión Masiva de Datos de Prueba (Semillas)

**Objetivo**: Poblar el sistema con datos realistas y consistentes de extremo a extremo (**mínimo 30+ registros por cada flujo/proceso**), **sin crear usuarios administradores adicionales** (se mantiene 1 solo `admin` y los 2 encargados de sucursal), de modo que todos los gráficos, tablas, paginaciones, KPIs, reportes CSV/PDF, liquidaciones y flujos en vivo luzcan completos.

### 3.1 Arquitectura modular de semillas

Para mantener `backend/src/base-datos/semillas/` limpio, rápido e idempotente, dividir las semillas en módulos ejecutados dentro de una sola transacción desde `ejecutar-semillas.ts`:

1. **`semilla-catalogo-estructura.ts`** (base):
   - Mantener **1 Administrador** (`admin`) y **2 Encargados** (`encargado.senkata`, `encargado.villaadela`).
   - Ampliar **Barberos** de 4 a **10 barberos** (5 en Senkata, 5 en Villa Adela) con turnos en `turno_empleado` y variedad de `TipoHorario` (`COMPLETO`, `MEDIO_TIEMPO`, `FINES_SEMANA`).
   - Ampliar **Servicios** a **12 servicios** (cortes, barba, afeitado, colorimetría, tratamientos, infantil) y **Combos** a **4 combos** activos.
   - Ampliar **Marcas** a **5 marcas** profesionales y **Productos** a **18 productos** (algunos con `controlaVencimiento: true`).
   - *Optimización de rendimiento*: calcular una única vez el hash `bcrypt` de `CONTRASENA_DEMO` antes del bucle de creación de usuarios para que las semillas completen en < 2 segundos.

2. **`semilla-personas-formacion.ts`** (clientes, asistencias, ausencias, capacitaciones y seminarios):
   - **Clientes**: **45 clientes** totales (32 con cuenta `Rol.CLIENTE` y 13 clientes walk-in sin usuario), con CIs, teléfonos, oficios, barberos preferidos asignados y fechas de creación escalonadas en los últimos 90 días (para nutrir el gráfico *Clientes nuevos vs. recurrentes*).
   - **Asistencias (`asistencias`)**: **≥ 60 registros** en los últimos 30 días distribuidos entre los empleados (con horas de ingreso/salida reales).
   - **Ausencias (`ausencias_empleado`)**: **≥ 12 registros** (`PERMISO`, `DIA_LIBRE`, `VACACIONES`).
   - **Capacitaciones (`capacitaciones`)**: **≥ 30 registros** (`CAPACITACION` y `REUNION`) distribuidos entre fechas pasadas y próximas, con asistentes vinculados.
   - **Seminarios de marca (`seminarios_marca`)**: **≥ 30 seminarios** distribuidos entre las 5 marcas (pasados y programados).

3. **`semilla-inventario.ts`** (lotes, stock y movimientos):
   - **Stock por sucursal (`stock_sucursal`)**: los 18 productos x 2 sucursales = **36 registros**, dejando intencionalmente **4 productos con stock bajo/igual al mínimo** para activar la alerta del dashboard.
   - **Lotes (`lote_producto`)**: **≥ 36 lotes** con códigos y fechas de vencimiento (algunos próximos a vencer).
   - **Movimientos de inventario (`movimientos_inventario`)**: **≥ 45 movimientos** previos de `ENTRADA`, `AJUSTE` y `TRANSFERENCIA` entre Senkata y Villa Adela (los movimientos `SALIDA` por ventas se generan en el flujo comercial).

4. **`semilla-flujo-comercial.ts`** (proceso completo encadenado en orden causal durante los últimos 45 días + hoy + próximos 10 días):
   Cada operación respeta exactamente las reglas de negocio del sistema:
   - **Cajas y Arqueos (`cajas` y `movimientos_caja`)**:
     - **32 cajas cerradas** (16 días x 2 sucursales) con `montoInicial`, `efectivoEsperado`, `efectivoContado` y `diferencia` coherentes.
     - **2 cajas abiertas hoy** (1 en Senkata y 1 en Villa Adela) para permitir cobros e ingresos en vivo durante la demostración.
   - **Bloqueos de agenda (`bloqueos_horario`)**: **≥ 18 bloqueos** por mantenimiento, almuerzo o eventos.
   - **Citas (`citas` + `detalles_cita`) — ≥ 70 citas en total**:
     - **40 citas `COMPLETADA`** en los últimos 45 días (cada una con su `Pago` de `ADELANTO` `CONFIRMADO` por `QR` y su `MovimientoCaja`).
     - **14 citas `CONFIRMADA`** distribuidas entre hoy y los próximos 7 días (con adelanto confirmado, visibles en la agenda y en *Próximas citas de hoy*).
     - **8 citas `PENDIENTE`** para hoy/mañana con `Pago` `ADELANTO` `PENDIENTE` (para demostrar la confirmación de pagos QR en `/panel/pagos`).
     - **8 citas `CANCELADA` / `NO_SE_PRESENTO`** (con motivos de cancelación) para poblar los estados en reportes de ocupación.
   - **Atenciones, Cobros, Puntos y Valoraciones (`atenciones`, `detalles_atencion`, `pagos`, `valoraciones`, `movimientos_puntos`)**:
     - **40 atenciones `PAGADA`** originadas desde las 40 citas completadas.
     - **18 atenciones `PAGADA` walk-in** (sin cita previa, con clientes registrados o libres).
     - **4 atenciones activas hoy (`EN_CURSO` / `FINALIZADA`)** listas para cobrar en vivo durante la presentación.
     - Total: **62 atenciones** (≥ 58 cobradas y pagadas).
     - Cada atención `PAGADA` genera: `Pago` (`ATENCION`, alternando `EFECTIVO` y `QR`), asiento en `MovimientoCaja`, acumulación de puntos (`MovimientoPuntos` `ACUMULACION`, más ~12 casos con `CANJE` de descuento) y **≥ 38 `Valoracion`** (puntuaciones entre 3 y 5 estrellas con comentarios realistas).
   - **Ventas de productos (`ventas` + `detalles_venta`)**:
     - **≥ 35 ventas** (combinación de ventas en mostrador y ventas anexadas al cobro de atenciones), cada una con descuento de `StockSucursal`, `MovimientoInventario` (`SALIDA`), `Pago` (`VENTA`) y `MovimientoCaja`.
   - **Regalías / Comisiones y Liquidaciones (`comisiones` + `liquidaciones_comision`)**:
     - **≥ 75 registros en `comisiones`** derivados de las atenciones pagadas (50% general / 40% con productos) y ventas de productos (10% vendedor).
     - **≥ 30 registros en `liquidaciones_comision`** por periodos semanales/quincenales y por barbero: ~20 marcadas como **pagadas** (`pagadaEn` definido) y ~10 **pendientes de pago** (`pagadaEn: null`) para probar el pago en `/panel/comisiones`.
   - **Notificaciones y Auditoría (`notificaciones`, `auditoria`)**:
     - **≥ 35 notificaciones** (confirmaciones de cita, recordatorios, alertas de stock bajo) y **≥ 35 registros de auditoría** históricos.

- **Scripts en `backend/package.json`**:
  - Mantener `npm run semilla` idempotente (verifica si ya existe el volumen completo o usa un marcador/conteo antes de generar lotes comerciales para no duplicar si se ejecuta dos veces).
  - Agregar `npm run semilla:reiniciar` (opcional para desarrollo: limpia datos operativos en orden respetando claves foráneas y vuelve a sembrar limpio).

---

## Fase 4 — Rediseño Visual Moderno y Minimalista (Sin verde, sin bordes cuadrados, fotos a color, modales y vistas por rol)

### 4.1 Diagnóstico actual

Al revisar `frontend/src/index.css` y los componentes UI actuales:
- **Paleta verde**: `--salvia: #e6ebe8`, `--pino: #2b3f36`, `--pino-noche: #1e2c26` dominan fondos, barras laterales, tarjetas seleccionadas y encabezados.
- **Aspecto cuadrado**: `--radius-sm: 1px; --radius-md: 2px; --radius-lg: 2px; --radius-xl: 3px;` más `rounded-none` en botones y avatares del portal.
- **Fotos sin color**: `.foto-bn { filter: grayscale(1) contrast(1.05); }` convierte todas las fotografías (hero, servicios, combos, salón, equipo, login) a blanco y negro.

### 4.2 Nueva paleta minimalista moderna (Cero verde)

Renovar las variables CSS en `frontend/src/index.css` adoptando una estética **editorial contemporánea: Neutro Marfil/Piedra + Grafito Carbón + Acento Ámbar/Cobre y Azul Pizarra**:

| Token | Valor Modo Claro | Valor Modo Oscuro (`.dark`) | Uso |
|---|---|---|---|
| `--fondo` | `#F7F7F5` (marfil neutro) | `#0B0C0F` (obsidiana) | Fondo general de la app |
| `--superficie` | `#FFFFFF` | `#14161B` | Tarjetas, tablas y modales |
| `--superficie-2` | `#EFEFEA` | `#1D2028` | Hover, chips y superficies secundarias |
| `--borde` | `#E3E3DD` | `#272B36` | Divisores sutiles |
| `--texto` | `#14151A` | `#F4F4F6` | Texto principal |
| `--texto-suave` | `#646873` | `#9CA3AF` | Etiquetas y subtítulos |
| `--bloque` / `--primario` | `#16181D` (grafito oscuro) | `#F4F4F6` / `#1D2029` | Sidebar, header portal, CTA primario |
| `--realce` / `--acento` | `#D97745` (cobre/terracota moderno) | `#EA8C5C` | Botones destacados, iconos y acentos |
| `--exito` | `#0284C7` (azul cielo intenso) | `#38BDF8` | Estados confirmados/activos *(sin usar verde)* |
| `--aviso` | `#D97706` (ámbar) | `#F59E0B` | Pendientes y alertas |
| `--peligro` | `#DC2626` (carmesí) | `#F87171` | Cancelados, errores y eliminación |
| `--grafico-1..6` | `#16181D`, `#D97745`, `#2563EB`, `#7C3AED`, `#0891B2`, `#EAB308` | Versión luminosa adaptada | Gráficos de Recharts |

- Actualizar `theme_color` y `background_color` en `frontend/index.html` y `frontend/vite.config.ts` a `#16181D` y `#F7F7F5`.

### 4.3 Geometría suave y componentes modernos

- **Escala de radios en `frontend/src/index.css`**:
  - `--radius-sm: 0.5rem` (8px), `--radius-md: 0.75rem` (12px), `--radius-lg: 1rem` (16px), `--radius-xl: 1.25rem` (20px), `--radius-2xl: 1.5rem` (24px).
- **Componentes UI base**:
  - `frontend/src/componentes/ui/boton.tsx`: `rounded-xl` (o `rounded-full` para botones CTA principales y pills), transiciones suaves con elevación ligera en hover (`hover:-translate-y-0.5`).
  - `frontend/src/componentes/ui/tarjeta.tsx`: `rounded-2xl border border-borde/70 bg-superficie shadow-sm transition-shadow hover:shadow-md`.
  - `frontend/src/componentes/ui/entrada.tsx`: `rounded-xl` con anillo de foco limpio `focus:ring-realce/25` y `accent-[var(--realce)]` en casillas.
  - `frontend/src/componentes/ui/dialogo.tsx`: `rounded-2xl` con fondo translúcido (`backdrop-blur-md`) y cabecera/pie bien espaciados.
  - `frontend/src/componentes/ui/insignia.tsx`: `rounded-full px-2.5 py-0.5` (estilo *pill* moderno).
  - `frontend/src/componentes/comunes/tarjeta-metrica.tsx`: reemplazar la línea lateral cuadrada por tarjetas limpias `rounded-2xl` con icono en contenedor redondeado suave y badge de tendencia/detalle.

### 4.4 Tratamiento moderno de fotografías (A color, con profundidad y bordes suaves)

- Reemplazar `.foto-bn` (eliminar `grayscale(1)`) por `.foto-editorial` en `frontend/src/index.css` manteniendo colores naturales ricos (`saturate-[1.06] contrast-[1.03]`).
- `frontend/src/componentes/comunes/ornamentos.tsx` (`FotoEnMarco`): usar `rounded-3xl overflow-hidden shadow-lg` en la foto y `rounded-3xl` con acento sutil en el marco posterior en lugar de bloques rectos.
- `frontend/src/funcionalidades/portal/componentes/tarjeta-servicio.tsx` (`TarjetaServicioFoto`):
  - Contenedor `rounded-2xl overflow-hidden border border-borde/70 shadow-sm hover:shadow-lg transition-all`.
  - Imagen a todo color con gradiente sutil inferior y **badge flotante glassmorphism** (`backdrop-blur-md bg-black/55 text-white rounded-full`) mostrando categoría o descuento `%`.
  - Botón `Reservar` redondeado (`rounded-xl` / `rounded-full`).
- `frontend/src/funcionalidades/portal/paginas/inicio.tsx` y `catalogo.tsx`:
  - Quitar `rounded-none` en tarjetas de combos, esqueletos y avatares del equipo (`rounded-2xl` en fotos del equipo, con hover sutil y etiqueta de sucursal en pill).
  - En la sección de combos y "Visítanos", aplicar `rounded-2xl` y `rounded-3xl` a las tarjetas e imágenes superpuestas.
- `frontend/src/funcionalidades/autenticacion/diseno-autenticacion.tsx`:
  - Mostrar la fotografía a todo color con `rounded-3xl shadow-2xl` y overlay gradiente suave sobre fondo grafito oscuro.

### 4.5 Vistas diferenciadas por Rol y Modales Interactivos en el Panel

- **Mejora del layout del Panel (`frontend/src/disenos/diseno-administrativo.tsx`)**:
  - Sidebar grafito oscuro (`#16181D`) con elementos activos estilo *pill* redondeado (`rounded-xl`) y acento cobre (`#D97745`), badge con el **rol activo** en cabecera/perfil, y selector de sucursal estilizado.
- **Dashboard por Rol (`frontend/src/funcionalidades/panel/paginas/panel.tsx` y `mi-dia.tsx`)**:
  - **`ADMINISTRADOR`**: Dashboard ejecutivo con 4 KPIs globales/por sucursal, comparativa visual de ingresos Senkata vs Villa Adela, alertas accionables (stock bajo, pagos pendientes, liquidaciones sin pagar) y accesos rápidos.
  - **`ENCARGADO`**: Centro operativo de sucursal con tarjeta en vivo de **Caja abierta/cerrada** (botón rápido para abrir o registrar movimiento en **modal**), listado de **Pagos QR por confirmar** con botón que abre el **modal de revisión** ahí mismo, y próximas citas del día.
  - **`BARBERO` (`MiDia`)**: Panel personal enfocado en su jornada: asistencia (Ingreso/Salida), tarjetas de citas del día con acción rápida en **modal**, listado de **Atenciones en curso** con botón directo a **Cobrar (modal)** y resumen de sus comisiones acumuladas/liquidadas.
  - **`CLIENTE` (Portal `/mi/*`)**: Tarjeta de fidelidad moderna en `/mi/puntos` con progreso visual, y acciones en modal en `/mi/citas` y `/mi/historial`.
- **Nuevos Modales (`Dialogo`) para flujos rápidos sin perder contexto**:
  1. **Portal público (`inicio.tsx` / `catalogo.tsx`)**: `DialogoDetalleServicio` (ver descripción completa, duración, precio y botón directo a `/reservar` desde el modal).
  2. **Atenciones (`/panel/atenciones`)**: `DialogoDetalleAtencion` al pulsar una atención de la tabla (permite ver ítems, finalizar atención y abrir `DialogoCobro` sin salir de `/panel/atenciones`).
  3. **Comisiones (`/panel/comisiones`)**: `DialogoConfirmarLiquidacion` (previsualiza el desglose de comisiones a liquidar por barbero antes de generar la liquidación).
  4. **Auditoría (`/panel/auditoria`)**: `DialogoDetalleAuditoria` (muestra en formato legible el usuario, IP, ruta, código de estado, fecha y JSON formateado de `datos`, que hoy solo aparece en un tooltip truncado).
  5. **Reportes (`/panel/reportes`)**: `DialogoVistaPreviaPdf` (previsualiza el PDF generado en pantalla antes de descargarlo).
  6. **Clientes y Empleados (`/panel/clientes`, `/panel/empleados`)**: Modal de **Resumen rápido** (últimas citas, puntos, comisiones/asistencia) con enlace opcional a la vista completa.

---

## Fase 5 — Contenerización Completa con Docker (Punto 18)

**Situación actual**: `docker-compose.yml` solo levanta `postgres` y `mailpit`.

- **Archivos a crear**:
  1. `backend/.dockerignore`: excluir `node_modules`, `dist`, `.env`, `uploads`, `coverage`, `*.log`.
  2. `backend/Dockerfile` (multi-stage con `node:22-alpine`):
     - Stage `builder`: instala dependencias, compila NestJS (`npm run build`).
     - Stage `runner`: copia `package*.json`, instala solo dependencias de producción (`npm ci --omit=dev`), copia `dist/`, crea directorio `uploads/`, expone puerto `3000` y ejecuta `node dist/main.js`.
     - *(Incluir script de arranque `docker-entrypoint.sh` o comando compuesto opcional para ejecutar migraciones y semillas de forma segura cuando se habilite `EJECUTAR_MIGRACIONES=true`)*.
  3. `frontend/.dockerignore`: excluir `node_modules`, `dist`, `dev-dist`, `.env*`, `*.log`.
  4. `frontend/nginx.conf`: configuración Nginx para SPA (`try_files $uri $uri/ /index.html`) + proxy inverso hacia el servicio `backend:3000` para `/api/`, `/archivos/` y `/socket.io/` (con soporte WebSocket `Upgrade`/`Connection`).
  5. `frontend/Dockerfile` (multi-stage):
     - Stage `builder` (`node:22-alpine`): `npm ci` + `npm run build`.
     - Stage `runner` (`nginx:1.27-alpine`): copia `dist/` a `/usr/share/nginx/html` y `nginx.conf` a `/etc/nginx/conf.d/default.conf`, expone puerto `80`.
- **Actualización de `docker-compose.yml`**:
  - Mantener `postgres` (`postgres:16-alpine` con `healthcheck: pg_isready`) y `mailpit`.
  - Agregar servicio `backend` (build `./backend`, depende de `postgres` healthy, variables `BD_HOST=postgres`, `SMTP_HOST=mailpit`, `URL_FRONTEND=http://localhost:5173`, volumen `uploads_backend:/app/uploads`, puerto `3000:3000`).
  - Agregar servicio `frontend` (build `./frontend`, depende de `backend`, puerto `5173:80`).
  - Documentar en `README.md` cómo levantar toda la pila con `docker compose up --build -d` y cómo correr migraciones/semillas dentro del contenedor `backend`.

---

## Fase 6 — Manifiestos de Kubernetes (Punto 19)

**Objetivo**: Permitir desplegar y demostrar toda la aplicación en un clúster local o remoto (Docker Desktop Kubernetes, Minikube o `kind`).

- **Carpeta `k8s/` a crear**:
  - `k8s/00-namespace.yaml`: `Namespace` `royal-barber`.
  - `k8s/01-configmap.yaml`: `ConfigMap` `barberia-config` con variables no sensibles (`PUERTO: "3000"`, `ENTORNO: "produccion"`, `BD_HOST: "postgres"`, `BD_PUERTO: "5432"`, `BD_NOMBRE: "royal_barber"`, `SMTP_HOST: "mailpit"`, `SMTP_PUERTO: "1025"`, `URL_FRONTEND`, `MAX_INTENTOS_LOGIN`, `MINUTOS_BLOQUEO_LOGIN`).
  - `k8s/02-secret.yaml`: `Secret` plantilla (`barberia-secretos`) con valores de ejemplo/placeholder (`BD_USUARIO`, `BD_CONTRASENA`, `JWT_SECRETO_ACCESO`, `JWT_SECRETO_REFRESCO`, `ADMIN_CORREO`, `ADMIN_CONTRASENA`).
  - `k8s/03-postgres.yaml`: `PersistentVolumeClaim` (`1Gi`) + `Deployment` (o `StatefulSet`) `postgres` + `Service` `ClusterIP` en puerto `5432` con probe `pg_isready`.
  - `k8s/04-mailpit.yaml`: `Deployment` y `Service` `mailpit` (`1025` SMTP y `8025` UI web).
  - `k8s/05-backend.yaml`: `PersistentVolumeClaim` para `uploads` + `Deployment` `backend` (`replicas: 1`, `readinessProbe` y `livenessProbe` HTTP) + `Service` `ClusterIP` en puerto `3000` + `Job` de ejemplo `k8s/05b-job-migracion.yaml` para ejecutar migraciones y semillas.
  - `k8s/06-frontend.yaml`: `Deployment` `frontend` (`replicas: 2`, imagen Nginx del frontend) + `Service` `ClusterIP` (o `NodePort` `30080` para pruebas rápidas sin Ingress).
  - `k8s/07-ingress.yaml`: `Ingress` NGINX enrutando `/` al `Service` `frontend` y `/api`, `/archivos`, `/socket.io` al `Service` `backend`.
  - `k8s/README.md`: guía paso a paso de demostración (`kubectl apply -f k8s/`, `kubectl get all -n royal-barber`, `kubectl logs`, `kubectl port-forward`, escalado de réplicas).

---

## Fase 7 — Verificación Final antes del Despliegue (Puntos 16 y 17)

Antes de pasar al despliegue en **Vercel (frontend) + Neon (PostgreSQL)** y subida final a **GitHub / Telegram**:

1. **Verificación automatizada**:
   - Backend: `npm run lint`, `npm run build`, `npm test`, `npm run test:e2e`.
   - Frontend: `npm run lint`, `npm run tipos`, `npm test`, `npm run build`.
   - Docker: `docker compose up --build -d` y prueba completa en `http://localhost:5173` y `http://localhost:3000/api/docs`.
   - Kubernetes: validación con `kubectl apply --dry-run=client -f k8s/` (y despliegue en clúster local si está habilitado Docker Desktop K8s / Minikube).
2. **Checklist de presentación**:
   - Registro nuevo → ver barra **Débil / Intermedia / Fuerte** y encriptación en BD.
   - Login → ver **CAPTCHA** y probar **3 intentos fallidos** → ver bloqueo temporal con cuenta regresiva.
   - Recuperación de contraseña → correo en Mailpit y restablecimiento.
   - Reportes (`/panel/reportes`) → gráficos estadísticos + **descarga y vista previa en PDF**.
   - Datos abundantes (30+ registros por proceso) visibles en citas, pagos, atenciones, ventas, comisiones, liquidaciones, seminarios y reportes.
   - Nueva interfaz moderna minimalista (sin verde, bordes redondeados, fotos a color, modales y vistas por rol) tanto en escritorio como en vista móvil.
3. **Ajuste puntual al llegar al despliegue (Fase posterior)**:
   - Añadir soporte `DATABASE_URL` / `SSL` en `backend/src/configuracion/opciones-base-datos.ts` para **Neon**.
   - Parametrizar `VITE_API_URL` en `frontend/src/api/cliente-http.ts` y `socket.ts` para **Vercel** + `vercel.json` (rewrites SPA).
