export type Rol = 'ADMINISTRADOR' | 'ENCARGADO' | 'BARBERO' | 'CLIENTE';
export type EstadoCita = 'PENDIENTE' | 'CONFIRMADA' | 'CANCELADA' | 'COMPLETADA' | 'NO_SE_PRESENTO';
export type EstadoAtencion = 'EN_CURSO' | 'FINALIZADA' | 'PAGADA';
export type EstadoEmpleado = 'ACTIVO' | 'PERMISO' | 'DIA_LIBRE' | 'VACACIONES';
export type CargoEmpleado = 'ENCARGADO' | 'BARBERO';
export type TipoHorario = 'COMPLETO' | 'MEDIO_TIEMPO' | 'FINES_SEMANA';
export type TipoAusencia = 'PERMISO' | 'DIA_LIBRE' | 'VACACIONES';
export type MetodoPago = 'EFECTIVO' | 'QR';
export type TipoPago = 'ADELANTO' | 'ATENCION' | 'VENTA';
export type EstadoPago = 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO';
export type TipoMovimientoCaja = 'INGRESO' | 'EGRESO';
export type TipoMovimientoInventario = 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'TRANSFERENCIA';
export type TipoCapacitacion = 'CAPACITACION' | 'REUNION';

export interface Paginado<T> {
  datos: T[];
  meta: { pagina: number; limite: number; total: number; totalPaginas: number };
}

export interface ErrorApi {
  codigoEstado: number;
  mensaje: string;
  errores?: { campo: string; mensaje: string }[];
  detalles?: {
    intentosRestantes?: number;
    bloqueadoHasta?: string;
    segundosRestantes?: number;
  };
}

export interface Entidad {
  id: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface UsuarioSesion {
  id: string;
  correo: string;
  nombreUsuario: string;
  nombreCompleto: string;
  rol: Rol;
  sucursalId?: string | null;
  empleadoId?: string | null;
  clienteId?: string | null;
}

export interface RespuestaSesion {
  tokenAcceso: string;
  usuario: UsuarioSesion;
}

export interface HorarioSucursal {
  id?: string;
  diaSemana: number;
  horaApertura: string;
  horaCierre: string;
}

export interface Sucursal extends Entidad {
  nombre: string;
  direccion: string;
  telefono: string | null;
  activa: boolean;
  horarios: HorarioSucursal[];
}

export interface Turno {
  id?: string;
  diaSemana: number;
  horaInicio: string;
  horaFin: string;
}

export interface Empleado extends Entidad {
  nombreCompleto: string;
  ci: string;
  telefono: string;
  direccion: string | null;
  fechaNacimiento: string | null;
  fotoUrl: string | null;
  sucursalId: string;
  sucursal?: Sucursal;
  cargo: CargoEmpleado;
  tipoHorario: TipoHorario;
  estado: EstadoEmpleado;
  turnos?: Turno[];
  usuario?: { id: string; correo: string; nombreUsuario: string; activo: boolean };
}

export interface Asistencia extends Entidad {
  empleadoId: string;
  empleado?: Empleado;
  fecha: string;
  horaIngreso: string;
  horaSalida: string | null;
  horasTrabajadas?: number | null;
}

export interface Ausencia extends Entidad {
  empleadoId: string;
  empleado?: Empleado;
  tipo: TipoAusencia;
  fechaInicio: string;
  fechaFin: string;
  motivo: string | null;
}

export interface Cliente extends Entidad {
  usuarioId: string | null;
  usuario?: { nombreUsuario: string; correo: string } | null;
  nombreCompleto: string;
  ci: string | null;
  telefono: string | null;
  oficio: string | null;
  fechaNacimiento: string | null;
  fotoUrl: string | null;
  barberoPreferidoId: string | null;
  barberoPreferido?: Empleado | null;
  puntos: number;
  esFrecuente: boolean;
  aceptaPromociones: boolean;
}

export interface Servicio extends Entidad {
  nombre: string;
  descripcion: string | null;
  categoria: string | null;
  precio: number;
  duracionMinutos: number;
  usaProductos: boolean;
  porcentajeComision: number | null;
  activo: boolean;
}

export interface Combo extends Entidad {
  nombre: string;
  descripcion: string | null;
  porcentajeDescuento: number;
  estado: 'ACTIVO' | 'INACTIVO';
  fechaInicio: string | null;
  fechaFin: string | null;
  servicios: Servicio[];
  precioOriginal: number;
  precioFinal: number;
  duracionTotal: number;
  vigente: boolean;
}

export interface ItemCotizado {
  servicioId: string | null;
  comboId: string | null;
  nombre: string;
  precioLista: number;
  precioUnitario: number;
  descuento: number;
  duracionMinutos: number;
}

export interface Cotizacion {
  items: ItemCotizado[];
  subtotal: number;
  descuento: number;
  total: number;
  duracionTotal: number;
}

export interface DisponibilidadBarbero {
  barberoId: string;
  nombreBarbero: string;
  fotoUrl: string | null;
  horarios: string[];
}

export interface RespuestaDisponibilidad {
  fecha: string;
  duracionMinutos: number;
  total: number;
  barberos: DisponibilidadBarbero[];
}

export interface DetalleServicio {
  id: string;
  nombre: string;
  precioUnitario: number;
  duracionMinutos?: number;
  servicioId: string | null;
  comboId: string | null;
  descuento?: number;
}

export interface PagoQr {
  id: string;
  codigoReferencia: string;
  monto: number;
  estado: EstadoPago;
  qrImagenBase64: string;
}

export interface Cita extends Entidad {
  codigoReferencia: string;
  clienteId: string;
  cliente: Cliente;
  sucursalId: string;
  sucursal: Sucursal;
  barberoId: string;
  barbero: Empleado;
  inicio: string;
  fin: string;
  estado: EstadoCita;
  detalles: string | null;
  precioTotal: number;
  montoAdelanto: number;
  expiraEn: string | null;
  motivoCancelacion: string | null;
  detallesServicio: DetalleServicio[];
  pago?: PagoQr | null;
  dentroDePlazo?: boolean;
  limiteCambios?: string;
  horasMinimasCancelacion?: number;
}

export interface EventoCalendario {
  id: string;
  tipo: 'CITA' | 'BLOQUEO' | 'CAPACITACION';
  titulo: string;
  inicio: string;
  fin: string;
  estado: string | null;
  barberoId: string | null;
  sucursalId: string;
  detalle: Record<string, unknown>;
}

export interface Valoracion extends Entidad {
  atencionId: string;
  puntuacion: number;
  comentario: string | null;
  atencion?: Atencion;
  cliente?: Cliente;
}

export interface Atencion extends Entidad {
  citaId: string | null;
  clienteId: string | null;
  cliente: Cliente | null;
  nombreClienteLibre: string | null;
  barberoId: string;
  barbero: Empleado;
  sucursalId: string;
  sucursal: Sucursal;
  inicio: string;
  fin: string | null;
  subtotal: number;
  descuento: number;
  total: number;
  detalles: string | null;
  estado: EstadoAtencion;
  detallesServicio: DetalleServicio[];
  valoracion?: Valoracion | null;
  adelantoPagado?: number;
  saldoPendiente?: number;
}

export interface ResultadoCobro {
  subtotal: number;
  descuento: number;
  descuentoPuntos: number;
  total: number;
  adelanto: number;
  montoCobrado: number;
  comisionBarbero: number;
  puntosGanados: number;
  venta: { id: string; total: number } | null;
  totalConProductos: number;
}

export interface Pago extends Entidad {
  tipo: TipoPago;
  metodo: MetodoPago;
  monto: number;
  estado: EstadoPago;
  codigoReferencia: string;
  sucursalId: string;
  sucursal?: Sucursal;
  cita?: Cita | null;
  observacion: string | null;
  confirmadoEn: string | null;
}

export interface MovimientoCaja extends Entidad {
  tipo: TipoMovimientoCaja;
  concepto: string;
  monto: number;
  metodo: MetodoPago;
}

export interface ResumenCaja {
  ingresosEfectivo: number;
  egresosEfectivo: number;
  ingresosQr: number;
  egresosQr: number;
  totalIngresos: number;
  totalEgresos: number;
  montoEsperadoEfectivo: number;
}

export interface Caja extends Entidad {
  sucursalId: string;
  sucursal?: Sucursal;
  apertura: string;
  cierre: string | null;
  montoInicial: number;
  montoEsperado: number | null;
  montoContado: number | null;
  diferencia: number | null;
  estado: 'ABIERTA' | 'CERRADA';
  observaciones: string | null;
  movimientos?: MovimientoCaja[];
  resumen?: ResumenCaja;
}

export interface Comision extends Entidad {
  empleadoId: string;
  empleado?: Empleado;
  concepto: string;
  montoBase: number;
  porcentaje: number;
  monto: number;
  liquidacionId: string | null;
}

export interface ResumenComision {
  empleadoId: string;
  nombre: string;
  cantidad: number;
  generado: number;
  comision: number;
  pendiente: number;
}

export interface Liquidacion extends Entidad {
  empleadoId: string;
  empleado?: Empleado;
  periodoInicio: string;
  periodoFin: string;
  total: number;
  pagadaEn: string | null;
}

export interface Marca extends Entidad {
  nombre: string;
  contacto: string | null;
  telefono: string | null;
  correo: string | null;
  descripcion: string | null;
  cantidadProductos?: number;
  seminarios?: { id: string; titulo: string; fecha: string; descripcion: string | null }[];
  productos?: Producto[];
}

export interface Producto extends Entidad {
  nombre: string;
  descripcion: string | null;
  codigo: string | null;
  precioVenta: number;
  costo: number;
  marcaId: string | null;
  marca?: Marca | null;
  controlaVencimiento: boolean;
  activo: boolean;
}

export interface StockProducto {
  producto: { id: string; nombre: string; codigo: string | null; precioVenta: number; costo: number; marca: string | null };
  existencias: { sucursalId: string; sucursal: string; cantidad: number; stockMinimo: number; bajoStock: boolean }[];
  cantidadTotal: number;
}

export interface MovimientoInventario extends Entidad {
  producto: Producto;
  sucursal: Sucursal;
  tipo: TipoMovimientoInventario;
  cantidad: number;
  saldoResultante: number;
  motivo: string;
  referencia: string | null;
}

export interface LoteProducto extends Entidad {
  producto: Producto;
  sucursal: Sucursal;
  cantidad: number;
  fechaVencimiento: string;
  vencido: boolean;
}

export interface Venta extends Entidad {
  sucursalId: string;
  sucursal?: Sucursal;
  cliente?: Cliente | null;
  vendedor?: Empleado | null;
  metodo: MetodoPago;
  total: number;
  detalles: { id: string; producto: Producto; cantidad: number; precioUnitario: number; subtotal: number }[];
}

export interface Capacitacion extends Entidad {
  tipo: TipoCapacitacion;
  tematica: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  lugar: string;
  instructor: string;
  sucursalId: string;
  sucursal?: Sucursal;
  marcaId: string | null;
  marca?: Marca | null;
  bloquearAgenda: boolean;
  asistentes: Empleado[];
}

export interface Notificacion extends Entidad {
  tipo: string;
  titulo: string;
  mensaje: string;
  leidaEn: string | null;
}

export interface MovimientoPuntos extends Entidad {
  tipo: 'ACUMULACION' | 'CANJE' | 'AJUSTE';
  puntos: number;
  descripcion: string;
}

export interface EstadoPuntos {
  saldo: number;
  equivalenteBolivianos: number;
  esFrecuente: boolean;
  bolivianosPorPunto: number;
  valorPuntoBolivianos: number;
  movimientos: MovimientoPuntos[];
}

export interface HistorialAtencion {
  id: string;
  fecha: string;
  estado: EstadoAtencion;
  sucursal: string;
  barbero: string;
  servicios: { nombre: string; precio: number }[];
  subtotal: number;
  descuento: number;
  total: number;
  detalles: string | null;
  puntuacion: number | null;
  comentario: string | null;
  puedeValorar: boolean;
}

export interface ParametroConfiguracion {
  clave: string;
  valor: string;
  descripcion: string;
}

export interface Panel {
  ingresosHoy: number;
  ingresosMes: number;
  citasHoy: number;
  atencionesHoy: number;
  pagosPendientes: number;
  productosStockBajo: number;
  valoracionPromedioMes: number;
  clientesNuevosMes: number;
  ingresosUltimos7Dias: { dia: string; total: number }[];
  proximasCitas: { id: string; inicio: string; estado: EstadoCita; cliente: string; barbero: string }[];
}

export interface RegistroAuditoria {
  id: string;
  usuarioNombre: string | null;
  tipoEvento?: string;
  accion: string;
  entidad: string;
  ruta: string;
  codigoEstado: number;
  ip: string | null;
  navegador?: string | null;
  fecha: string;
  datos: Record<string, unknown> | null;
}
