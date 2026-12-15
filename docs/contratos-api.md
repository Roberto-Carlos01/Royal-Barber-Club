# Contratos de la API REST — Royal Barber Club

Documento generado a partir de la especificación OpenAPI del backend. La documentación interactiva está disponible en `/api/docs`.

## Convenciones

- Prefijo base: `/api/v1`. Formato JSON. Fechas en ISO-8601 con zona `America/La_Paz` (-04:00). Montos en bolivianos con 2 decimales.
- Autenticación: `Authorization: Bearer <tokenAcceso>` (JWT de 15 min). El token de refresco viaja en la cookie httpOnly `token_refresco`.
- Listados paginados: `?pagina=1&limite=20&buscar=&orden=ASC|DESC` → `{ datos: T[], meta: { pagina, limite, total, totalPaginas } }`.
- Errores: `{ codigoEstado, mensaje, errores?: [{ campo, mensaje }], ruta, fecha }`.
- Tiempo real: Socket.IO en el espacio `/agenda`. El cliente emite `unirse-sucursal { sucursalId }` y recibe `cita-creada`, `cita-actualizada`, `bloqueo-actualizado`.

## Roles

| Rol | Alcance |
|---|---|
| ADMINISTRADOR | Acceso total y consolidado de todas las sucursales |
| ENCARGADO | Agenda, caja, inventario, pagos y personal de su sucursal |
| BARBERO | Su agenda, sus atenciones, asistencia y comisiones |
| CLIENTE | Portal: reservas, historial, puntos, perfil y valoraciones |

## Agenda

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/agenda/disponibilidad` | query: sucursalId, fecha, serviciosIds, combosIds, barberoId, excluirCitaId |
| GET | `/agenda/calendario` | query: sucursalId, desde, hasta, barberoId |
| POST | `/agenda/bloqueos` | `CrearBloqueoDto { sucursalId: string, empleadoId?: string, inicio: string, fin: string, motivo: string }` |
| PATCH | `/agenda/bloqueos/{id}` | `ActualizarBloqueoDto { sucursalId?: string, empleadoId?: string, inicio?: string, fin?: string, motivo?: string }` |
| DELETE | `/agenda/bloqueos/{id}` | — |

## Asistencias

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/asistencias` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, empleadoId |
| GET | `/asistencias/hoy` | — |
| POST | `/asistencias/ingreso` | — |
| POST | `/asistencias/salida` | — |
| POST | `/asistencias/ingreso-manual` | `RegistrarAsistenciaManualDto { empleadoId: string }` |
| POST | `/asistencias/salida-manual` | `RegistrarAsistenciaManualDto { empleadoId: string }` |

## Atenciones

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| POST | `/atenciones` | `CrearAtencionDto { citaId?: string, clienteId?: string, nombreClienteLibre?: string, barberoId?: string, serviciosIds?: string[], combosIds?: string[], detalles?: string, idLocal?: string }` |
| GET | `/atenciones` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, barberoId, clienteId, estado |
| GET | `/atenciones/mias` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, barberoId, clienteId, estado |
| GET | `/atenciones/valoraciones` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, barberoId, clienteId, estado |
| GET | `/atenciones/{id}` | — |
| PATCH | `/atenciones/{id}` | `ActualizarAtencionDto { serviciosIds?: string[], combosIds?: string[], detalles?: string, clienteId?: string }` |
| PATCH | `/atenciones/{id}/finalizar` | — |
| POST | `/atenciones/{id}/cobrar` | `CobrarAtencionDto { metodo: EFECTIVO|QR, puntosCanje?: number, productos?: ItemVentaDto[], idLocal?: string }` |
| POST | `/atenciones/{id}/valoracion` | `ValorarAtencionDto { puntuacion: number, comentario?: string }` |

## Auditoría

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/auditoria` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, entidad, usuarioId |

## Ausencias

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/ausencias` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, empleadoId, tipo |
| POST | `/ausencias` | `CrearAusenciaDto { empleadoId: string, tipo: PERMISO|DIA_LIBRE|VACACIONES, fechaInicio: string, fechaFin: string, motivo?: string }` |
| PATCH | `/ausencias/{id}` | `ActualizarAusenciaDto { empleadoId?: string, tipo?: PERMISO|DIA_LIBRE|VACACIONES, fechaInicio?: string, fechaFin?: string, motivo?: string }` |
| DELETE | `/ausencias/{id}` | — |

## Autenticación

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| POST | `/autenticacion/registro` | `RegistroDto { correo: string, contrasena: string, nombreCompleto: string, nombreUsuario: string, telefono?: string, aceptaTerminos: boolean }` |
| POST | `/autenticacion/verificar-correo` | `TokenDto { token: string }` |
| POST | `/autenticacion/reenviar-verificacion` | `ReenviarVerificacionDto { correo: string }` |
| POST | `/autenticacion/iniciar-sesion` | `IniciarSesionDto { identificador: string, contrasena: string }` |
| POST | `/autenticacion/refrescar` | — |
| POST | `/autenticacion/cerrar-sesion` | — |
| POST | `/autenticacion/olvide-contrasena` | `OlvideContrasenaDto { correo: string }` |
| POST | `/autenticacion/restablecer-contrasena` | `RestablecerContrasenaDto { token: string, nuevaContrasena: string }` |
| GET | `/autenticacion/perfil` | — |
| POST | `/autenticacion/cambiar-contrasena` | `CambiarContrasenaDto { contrasenaActual: string, nuevaContrasena: string }` |

## Cajas

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/cajas` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId |
| GET | `/cajas/resumen` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId |
| GET | `/cajas/actual` | query: sucursalId |
| GET | `/cajas/{id}` | — |
| POST | `/cajas/abrir` | `AbrirCajaDto { sucursalId: string, montoInicial: number }` |
| POST | `/cajas/{id}/movimientos` | `CrearMovimientoCajaDto { tipo: INGRESO|EGRESO, concepto: string, monto: number, metodo: EFECTIVO|QR, idLocal?: string }` |
| POST | `/cajas/{id}/cerrar` | `CerrarCajaDto { montoContado: number, observaciones?: string }` |

## Capacitaciones y reuniones

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/capacitaciones` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, tipo |
| POST | `/capacitaciones` | `CrearCapacitacionDto { tipo: CAPACITACION|REUNION, tematica: string, fecha: string, horaInicio: string, horaFin: string, lugar: string, instructor: string, sucursalId: string, marcaId?: string, asistentesIds: string[], bloquearAgenda: boolean }` |
| GET | `/capacitaciones/{id}` | — |
| PATCH | `/capacitaciones/{id}` | `ActualizarCapacitacionDto { tipo?: CAPACITACION|REUNION, tematica?: string, fecha?: string, horaInicio?: string, horaFin?: string, lugar?: string, instructor?: string, sucursalId?: string, marcaId?: string, asistentesIds?: string[], bloquearAgenda?: boolean }` |
| DELETE | `/capacitaciones/{id}` | — |

## Citas

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| POST | `/citas` | `CrearCitaDto { sucursalId: string, barberoId?: string, inicio: string, serviciosIds?: string[], combosIds?: string[], detalles?: string, clienteId?: string, sinAdelanto?: boolean }` |
| GET | `/citas` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, estados, barberoId, clienteId |
| GET | `/mi/citas` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, estados, barberoId, clienteId |
| GET | `/citas/{id}` | — |
| PATCH | `/citas/{id}/reprogramar` | `ReprogramarCitaDto { inicio: string, barberoId?: string }` |
| PATCH | `/citas/{id}/cancelar` | `CancelarCitaDto { motivo: string }` |
| PATCH | `/citas/{id}/no-se-presento` | — |

## Clientes

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/clientes` | query: pagina, limite, buscar, orden, soloFrecuentes |
| POST | `/clientes` | `CrearClienteDto { nombreCompleto: string, ci?: string, telefono?: string, oficio?: string, fechaNacimiento?: string, barberoPreferidoId?: string }` |
| GET | `/clientes/{id}` | — |
| PATCH | `/clientes/{id}` | `ActualizarClienteDto { nombreCompleto?: string, ci?: string, telefono?: string, oficio?: string, fechaNacimiento?: string, barberoPreferidoId?: string }` |
| DELETE | `/clientes/{id}` | — |
| POST | `/clientes/{id}/foto` | multipart `archivo` |
| GET | `/clientes/{id}/historial` | query: pagina, limite, buscar, orden |
| GET | `/clientes/{id}/puntos` | — |
| POST | `/clientes/{id}/puntos/canje` | `CanjearPuntosDto { puntos: number, descripcion: string }` |

## Combos y promociones

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/combos` | query: pagina, limite, buscar, orden, soloActivos |
| POST | `/combos` | `CrearComboDto { nombre: string, descripcion?: string, serviciosIds: string[], porcentajeDescuento: number, estado: ACTIVO|INACTIVO, fechaInicio?: string, fechaFin?: string }` |
| GET | `/combos/{id}` | — |
| PATCH | `/combos/{id}` | `ActualizarComboDto { nombre?: string, descripcion?: string, serviciosIds?: string[], porcentajeDescuento?: number, estado?: ACTIVO|INACTIVO, fechaInicio?: string, fechaFin?: string }` |
| DELETE | `/combos/{id}` | — |

## Comisiones

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/comisiones` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, empleadoId, soloPendientes |
| GET | `/comisiones/mias` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, empleadoId, soloPendientes |
| GET | `/comisiones/resumen` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, empleadoId, soloPendientes |
| GET | `/comisiones/liquidaciones` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, empleadoId, soloPendientes |
| POST | `/comisiones/liquidaciones` | `CrearLiquidacionDto { empleadoId: string, periodoInicio: string, periodoFin: string }` |
| PATCH | `/comisiones/liquidaciones/{id}/pagar` | — |

## Configuración

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/configuracion` | — |
| PATCH | `/configuracion` | — |
| GET | `/configuracion/publica` | — |

## Empleados

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/empleados` | query: pagina, limite, buscar, orden, sucursalId, cargo, estado |
| POST | `/empleados` | `CrearEmpleadoDto { nombreCompleto: string, ci: string, telefono: string, direccion?: string, fechaNacimiento?: string, sucursalId: string, cargo: ENCARGADO|BARBERO, tipoHorario: COMPLETO|MEDIO_TIEMPO|FINES_SEMANA, correo: string, nombreUsuario: string, contrasena: string }` |
| GET | `/empleados/{id}` | — |
| PATCH | `/empleados/{id}` | `ActualizarEmpleadoDto { nombreCompleto?: string, ci?: string, telefono?: string, direccion?: string, fechaNacimiento?: string, sucursalId?: string, cargo?: ENCARGADO|BARBERO, tipoHorario?: COMPLETO|MEDIO_TIEMPO|FINES_SEMANA, correo?: string }` |
| DELETE | `/empleados/{id}` | — |
| POST | `/empleados/{id}/foto` | multipart `archivo` |
| PATCH | `/empleados/{id}/estado` | `CambiarEstadoEmpleadoDto { estado: ACTIVO|PERMISO|DIA_LIBRE|VACACIONES }` |
| GET | `/empleados/{id}/turnos` | — |
| PUT | `/empleados/{id}/turnos` | `ActualizarTurnosDto { turnos: TurnoDto[] }` |

## Inventario

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/inventario/stock` | query: pagina, limite, buscar, orden, sucursalId, bajoStock |
| PATCH | `/inventario/stock/{productoId}` | `ActualizarStockMinimoDto { sucursalId: string, stockMinimo: number }` |
| POST | `/inventario/movimientos` | `CrearMovimientoInventarioDto { productoId: string, sucursalId: string, tipo: ENTRADA|SALIDA|AJUSTE|TRANSFERENCIA, cantidad: number, motivo: string, fechaVencimiento?: string, sucursalDestinoId?: string }` |
| GET | `/inventario/movimientos` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, productoId, tipo |
| GET | `/inventario/por-vencer` | query: dias, sucursalId |

## Marcas

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/marcas` | query: pagina, limite, buscar, orden |
| POST | `/marcas` | `CrearMarcaDto { nombre: string, contacto?: string, telefono?: string, correo?: string, descripcion?: string }` |
| GET | `/marcas/{id}` | — |
| PATCH | `/marcas/{id}` | `ActualizarMarcaDto { nombre?: string, contacto?: string, telefono?: string, correo?: string, descripcion?: string }` |
| DELETE | `/marcas/{id}` | — |
| POST | `/marcas/{id}/seminarios` | `CrearSeminarioDto { titulo: string, fecha: string, descripcion?: string }` |
| DELETE | `/marcas/{id}/seminarios/{seminarioId}` | — |

## Notificaciones

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/mi/notificaciones` | query: pagina, limite, buscar, orden |
| PATCH | `/mi/notificaciones/leidas` | — |
| PATCH | `/mi/notificaciones/{id}/leida` | — |

## Pagos

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/pagos` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, estado, tipo, metodo |
| GET | `/pagos/referencia/{codigo}` | — |
| PATCH | `/pagos/{id}/confirmar` | `ConfirmarPagoDto { observacion?: string }` |
| PATCH | `/pagos/{id}/rechazar` | `RechazarPagoDto { motivo: string }` |

## Portal del cliente

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/mi/perfil` | — |
| PATCH | `/mi/perfil` | `ActualizarPerfilClienteDto { nombreCompleto?: string, ci?: string, telefono?: string, oficio?: string, fechaNacimiento?: string, barberoPreferidoId?: string, aceptaPromociones?: boolean }` |
| POST | `/mi/perfil/foto` | multipart `archivo` |
| GET | `/mi/historial` | query: pagina, limite, buscar, orden |
| GET | `/mi/puntos` | — |
| GET | `/mi/datos/exportar` | — |
| DELETE | `/mi/cuenta` | — |

## Productos

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/productos` | query: pagina, limite, buscar, orden, marcaId |
| POST | `/productos` | `CrearProductoDto { nombre: string, descripcion?: string, codigo?: string, precioVenta: number, costo: number, marcaId?: string, controlaVencimiento?: boolean, activo?: boolean }` |
| GET | `/productos/{id}` | — |
| PATCH | `/productos/{id}` | `ActualizarProductoDto { nombre?: string, descripcion?: string, codigo?: string, precioVenta?: number, costo?: number, marcaId?: string, controlaVencimiento?: boolean, activo?: boolean }` |
| DELETE | `/productos/{id}` | — |

## Público

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/publico/barberos` | query: sucursalId |

## Reportes

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/reportes/panel` | query: sucursalId |
| GET | `/reportes/ingresos` | query: sucursalId, desde, hasta, agrupacion, formato |
| GET | `/reportes/productividad-barberos` | query: sucursalId, desde, hasta, agrupacion, formato |
| GET | `/reportes/servicios-populares` | query: sucursalId, desde, hasta, agrupacion, formato |
| GET | `/reportes/ocupacion` | query: sucursalId, desde, hasta, agrupacion, formato |
| GET | `/reportes/clientes-nuevos-recurrentes` | query: sucursalId, desde, hasta, agrupacion, formato |
| GET | `/reportes/movimiento-inventario` | query: sucursalId, desde, hasta, agrupacion, formato |

## Servicios

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/servicios` | query: pagina, limite, buscar, orden, soloActivos |
| POST | `/servicios` | `CrearServicioDto { nombre: string, descripcion?: string, categoria?: string, precio: number, duracionMinutos: number, usaProductos: boolean, porcentajeComision?: number, activo?: boolean }` |
| POST | `/servicios/cotizar` | `SeleccionCatalogoDto { serviciosIds?: string[], combosIds?: string[] }` |
| GET | `/servicios/{id}` | — |
| PATCH | `/servicios/{id}` | `ActualizarServicioDto { nombre?: string, descripcion?: string, categoria?: string, precio?: number, duracionMinutos?: number, usaProductos?: boolean, porcentajeComision?: number, activo?: boolean }` |
| DELETE | `/servicios/{id}` | — |

## Sincronización sin conexión

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| POST | `/sincronizacion/lote` | `LoteSincronizacionDto { operaciones: OperacionSincronizacionDto[] }` |

## Sucursales

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/sucursales` | — |
| POST | `/sucursales` | `CrearSucursalDto { nombre: string, direccion: string, telefono?: string }` |
| GET | `/sucursales/{id}` | — |
| PATCH | `/sucursales/{id}` | `ActualizarSucursalDto { nombre?: string, direccion?: string, telefono?: string, activa?: boolean }` |
| DELETE | `/sucursales/{id}` | — |
| GET | `/sucursales/{id}/horarios` | — |
| PUT | `/sucursales/{id}/horarios` | `ActualizarHorariosDto { horarios: HorarioDto[] }` |

## Usuarios

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| GET | `/usuarios` | query: pagina, limite, buscar, orden, rol |
| PATCH | `/usuarios/{id}/estado` | `CambiarEstadoUsuarioDto { activo: boolean }` |

## Ventas

| Método | Ruta | Cuerpo / parámetros |
|---|---|---|
| POST | `/ventas` | `CrearVentaDto { sucursalId: string, clienteId?: string, productos: ItemVentaDto[], metodo: EFECTIVO|QR, idLocal?: string }` |
| GET | `/ventas` | query: pagina, limite, buscar, orden, desde, hasta, sucursalId, vendedorId |
| GET | `/ventas/{id}` | — |

