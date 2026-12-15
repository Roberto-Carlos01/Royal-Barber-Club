import { Sucursal } from '../modulos/sucursales/entidades/sucursal.entidad';
import { HorarioSucursal } from '../modulos/sucursales/entidades/horario-sucursal.entidad';
import { Usuario } from '../modulos/usuarios/entidades/usuario.entidad';
import { TokenUsuario } from '../modulos/usuarios/entidades/token-usuario.entidad';
import { Empleado } from '../modulos/empleados/entidades/empleado.entidad';
import { TurnoEmpleado } from '../modulos/empleados/entidades/turno-empleado.entidad';
import { Asistencia } from '../modulos/empleados/entidades/asistencia.entidad';
import { AusenciaEmpleado } from '../modulos/empleados/entidades/ausencia-empleado.entidad';
import { Capacitacion } from '../modulos/capacitaciones/entidades/capacitacion.entidad';
import { Cliente } from '../modulos/clientes/entidades/cliente.entidad';
import { MovimientoPuntos } from '../modulos/clientes/entidades/movimiento-puntos.entidad';
import { Servicio } from '../modulos/catalogo/entidades/servicio.entidad';
import { Combo } from '../modulos/catalogo/entidades/combo.entidad';
import { BloqueoHorario } from '../modulos/agenda/entidades/bloqueo-horario.entidad';
import { Cita } from '../modulos/citas/entidades/cita.entidad';
import { DetalleCita } from '../modulos/citas/entidades/detalle-cita.entidad';
import { Atencion } from '../modulos/atenciones/entidades/atencion.entidad';
import { DetalleAtencion } from '../modulos/atenciones/entidades/detalle-atencion.entidad';
import { Valoracion } from '../modulos/atenciones/entidades/valoracion.entidad';
import { Comision } from '../modulos/comisiones/entidades/comision.entidad';
import { LiquidacionComision } from '../modulos/comisiones/entidades/liquidacion-comision.entidad';
import { Marca } from '../modulos/inventario/entidades/marca.entidad';
import { SeminarioMarca } from '../modulos/inventario/entidades/seminario-marca.entidad';
import { Producto } from '../modulos/inventario/entidades/producto.entidad';
import { StockSucursal } from '../modulos/inventario/entidades/stock-sucursal.entidad';
import { LoteProducto } from '../modulos/inventario/entidades/lote-producto.entidad';
import { MovimientoInventario } from '../modulos/inventario/entidades/movimiento-inventario.entidad';
import { Venta } from '../modulos/ventas/entidades/venta.entidad';
import { DetalleVenta } from '../modulos/ventas/entidades/detalle-venta.entidad';
import { Pago } from '../modulos/pagos/entidades/pago.entidad';
import { Caja } from '../modulos/cajas/entidades/caja.entidad';
import { MovimientoCaja } from '../modulos/cajas/entidades/movimiento-caja.entidad';
import { Notificacion } from '../modulos/notificaciones/entidades/notificacion.entidad';
import { ConfiguracionNegocio } from '../modulos/configuracion-negocio/entidades/configuracion-negocio.entidad';
import { Auditoria } from '../modulos/auditoria/entidades/auditoria.entidad';

export const ENTIDADES = [
  Sucursal,
  HorarioSucursal,
  Usuario,
  TokenUsuario,
  Empleado,
  TurnoEmpleado,
  Asistencia,
  AusenciaEmpleado,
  Capacitacion,
  Cliente,
  MovimientoPuntos,
  Servicio,
  Combo,
  BloqueoHorario,
  Cita,
  DetalleCita,
  Atencion,
  DetalleAtencion,
  Valoracion,
  Comision,
  LiquidacionComision,
  Marca,
  SeminarioMarca,
  Producto,
  StockSucursal,
  LoteProducto,
  MovimientoInventario,
  Venta,
  DetalleVenta,
  Pago,
  Caja,
  MovimientoCaja,
  Notificacion,
  ConfiguracionNegocio,
  Auditoria,
];
