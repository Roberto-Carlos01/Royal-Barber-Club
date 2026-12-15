import { EntityManager } from 'typeorm';
import { Caja } from '../../modulos/cajas/entidades/caja.entidad';
import { MovimientoCaja } from '../../modulos/cajas/entidades/movimiento-caja.entidad';
import { BloqueoHorario } from '../../modulos/agenda/entidades/bloqueo-horario.entidad';
import { Cita } from '../../modulos/citas/entidades/cita.entidad';
import { DetalleCita } from '../../modulos/citas/entidades/detalle-cita.entidad';
import { Atencion } from '../../modulos/atenciones/entidades/atencion.entidad';
import { DetalleAtencion } from '../../modulos/atenciones/entidades/detalle-atencion.entidad';
import { Valoracion } from '../../modulos/atenciones/entidades/valoracion.entidad';
import { Pago } from '../../modulos/pagos/entidades/pago.entidad';
import { Venta } from '../../modulos/ventas/entidades/venta.entidad';
import { DetalleVenta } from '../../modulos/ventas/entidades/detalle-venta.entidad';
import { MovimientoInventario } from '../../modulos/inventario/entidades/movimiento-inventario.entidad';
import { StockSucursal } from '../../modulos/inventario/entidades/stock-sucursal.entidad';
import { Comision } from '../../modulos/comisiones/entidades/comision.entidad';
import { LiquidacionComision } from '../../modulos/comisiones/entidades/liquidacion-comision.entidad';
import { MovimientoPuntos } from '../../modulos/clientes/entidades/movimiento-puntos.entidad';
import { Cliente } from '../../modulos/clientes/entidades/cliente.entidad';
import { Notificacion } from '../../modulos/notificaciones/entidades/notificacion.entidad';
import { Auditoria } from '../../modulos/auditoria/entidades/auditoria.entidad';
import { EstadoAtencion, EstadoCita } from '../../comun/enumeraciones/agenda.enum';
import {
  EstadoCaja,
  EstadoPago,
  MetodoPago,
  TipoMovimientoCaja,
  TipoMovimientoInventario,
  TipoMovimientoPuntos,
  TipoPago,
} from '../../comun/enumeraciones/finanzas.enum';
import { CanalNotificacion } from '../../comun/enumeraciones/notificacion.enum';
import { EstructuraSembrada } from './semilla-estructura';
import { codigoSeed, fechaEn, fechaTexto, redondearMonto } from './semillas-utilidades';

const COMENTARIOS_VALORACION = [
  'Excelente atención y puntualidad, muy recomendado.',
  'El degradado quedó impecable, volveré pronto.',
  'Muy buen ambiente y gran trato del barbero.',
  'Rápido, prolijo y con buenos productos.',
  'La mejor barbería de El Alto, 10 de 10.',
  'Buen corte y buen perfilado de barba con toalla caliente.',
];

const MOTIVOS_CANCELACION = [
  'Cambio de planes personales',
  'Tráfico en la avenida',
  'Reprogramó para otro día',
  'Reserva expirada por falta de pago',
];

const NAVEGADORES_DEMO = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Edg/131.0.0.0',
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
];

export async function sembrarFlujoComercial(
  gestor: EntityManager,
  estructura: EstructuraSembrada,
  clientes: Cliente[],
): Promise<void> {
  const repoCitas = gestor.getRepository(Cita);
  if ((await repoCitas.count()) >= 30) {
    return;
  }

  const { admin, senkata, villaAdela, encargados, barberos, servicios, combos, productos } = estructura;
  const sucursales = [senkata, villaAdela];
  const clientesConCuenta = clientes.filter((c) => Boolean(c.usuarioId));

  const repoCajas = gestor.getRepository(Caja);
  const repoMovCaja = gestor.getRepository(MovimientoCaja);
  const repoBloqueos = gestor.getRepository(BloqueoHorario);
  const repoAtenciones = gestor.getRepository(Atencion);
  const repoPagos = gestor.getRepository(Pago);
  const repoValoraciones = gestor.getRepository(Valoracion);
  const repoVentas = gestor.getRepository(Venta);
  const repoMovInv = gestor.getRepository(MovimientoInventario);
  const repoStock = gestor.getRepository(StockSucursal);
  const repoComisiones = gestor.getRepository(Comision);
  const repoLiquidaciones = gestor.getRepository(LiquidacionComision);
  const repoPuntos = gestor.getRepository(MovimientoPuntos);
  const repoClientes = gestor.getRepository(Cliente);
  const repoNotif = gestor.getRepository(Notificacion);
  const repoAuditoria = gestor.getRepository(Auditoria);

  // 1. Cajas cerradas históricas (32 cajas = 16 días x 2 sucursales) + 2 cajas abiertas hoy
  const cajasPorDiaSucursal = new Map<string, Caja>();
  for (let d = 1; d <= 16; d++) {
    const offset = -d * 2;
    for (let sIdx = 0; sIdx < sucursales.length; sIdx++) {
      const sucursal = sucursales[sIdx];
      const encargado = encargados[sIdx];
      const montoInicial = 150;
      const montoEsperado = 520 + ((d * 45 + sIdx * 60) % 450);
      const diferencia = d % 5 === 0 ? -5 : 0;
      const caja = await repoCajas.save(
        repoCajas.create({
          sucursalId: sucursal.id,
          apertura: fechaEn(offset, 8, 45),
          cierre: fechaEn(offset, 21, 10),
          montoInicial,
          montoEsperado,
          montoContado: montoEsperado + diferencia,
          diferencia,
          estado: EstadoCaja.CERRADA,
          abiertaPorId: encargado.usuarioId ?? admin.id,
          cerradaPorId: encargado.usuarioId ?? admin.id,
          observaciones: diferencia === 0 ? 'Arqueo conforme sin novedad' : 'Pequeño descuadre de cambio',
          creadoEn: fechaEn(offset, 8, 45),
        }),
      );
      cajasPorDiaSucursal.set(`${sucursal.id}:${d}`, caja);

      // Egreso operativo por jornada
      await repoMovCaja.save(
        repoMovCaja.create({
          cajaId: caja.id,
          tipo: TipoMovimientoCaja.EGRESO,
          concepto: d % 2 === 0 ? 'Compra de navajas y papel cuello' : 'Insumos de limpieza y café',
          monto: 25 + (d % 3) * 10,
          metodo: MetodoPago.EFECTIVO,
          usuarioId: encargado.usuarioId ?? admin.id,
          creadoEn: fechaEn(offset, 14, 15),
        }),
      );
    }
  }

  const cajasHoy: Caja[] = [];
  for (let sIdx = 0; sIdx < sucursales.length; sIdx++) {
    const cajaHoy = await repoCajas.save(
      repoCajas.create({
        sucursalId: sucursales[sIdx].id,
        apertura: fechaEn(0, 8, 45),
        montoInicial: 200,
        estado: EstadoCaja.ABIERTA,
        abiertaPorId: encargados[sIdx].usuarioId ?? admin.id,
        creadoEn: fechaEn(0, 8, 45),
      }),
    );
    cajasHoy.push(cajaHoy);
  }

  const obtenerCajaPara = (sucursalIdx: number, offsetDias: number): Caja => {
    if (offsetDias === 0) return cajasHoy[sucursalIdx];
    const bucket = Math.min(16, Math.max(1, Math.ceil(Math.abs(offsetDias) / 2)));
    return cajasPorDiaSucursal.get(`${sucursales[sucursalIdx].id}:${bucket}`) ?? cajasHoy[sucursalIdx];
  };

  // 2. Bloqueos de horario (20 bloqueos)
  for (let i = 0; i < 20; i++) {
    const barbero = barberos[i % barberos.length];
    const offset = i < 12 ? -(25 - i * 2) : i - 10;
    await repoBloqueos.save(
      repoBloqueos.create({
        sucursalId: barbero.sucursalId,
        empleadoId: barbero.id,
        inicio: fechaEn(offset, 13, 0),
        fin: fechaEn(offset, 14, 0),
        motivo: i % 3 === 0 ? 'Almuerzo y descanso' : i % 3 === 1 ? 'Mantenimiento de estación' : 'Reunión operativa',
      }),
    );
  }

  // 3. Flujo completo: Citas (70) -> Pagos adelanto -> Atenciones -> Cobros -> Puntos -> Valoraciones -> Comisiones
  const comisionesGeneradas: Comision[] = [];
  const visitasPorCliente = new Map<string, number>();
  const puntosPorCliente = new Map<string, number>();

  // 40 citas COMPLETADA (últimos 40 días) + sus 40 atenciones PAGADA
  for (let i = 0; i < 40; i++) {
    const sucursalIdx = i % 2;
    const sucursal = sucursales[sucursalIdx];
    const barberosSucursal = barberos.filter((b) => b.sucursalId === sucursal.id);
    const barbero = barberosSucursal[i % barberosSucursal.length];
    const cliente = clientes[i % clientesConCuenta.length];
    const servicio = servicios[i % servicios.length];
    const usaCombo = i % 6 === 0;
    const combo = combos[i % combos.length];

    const diasAtras = i < 6 ? 0 : -Math.max(1, Math.min(40, Math.floor((i - 4) * 1.1)));
    const horaCita = 9 + ((i * 2) % 9);
    const inicio = fechaEn(diasAtras, horaCita, 0);
    const duracion = usaCombo ? 60 : servicio.duracionMinutos;
    const fin = new Date(inicio.getTime() + duracion * 60_000);

    const precioTotal = usaCombo
      ? redondearMonto(combo.servicios.reduce((s, x) => s + x.precio, 0) * (1 - combo.porcentajeDescuento / 100))
      : servicio.precio;
    const adelanto = redondearMonto(precioTotal * 0.3);
    const caja = obtenerCajaPara(sucursalIdx, diasAtras);
    const codigoCita = codigoSeed('CIT', i + 1);

    const cita = await repoCitas.save(
      repoCitas.create({
        codigoReferencia: codigoCita,
        clienteId: cliente.id,
        sucursalId: sucursal.id,
        barberoId: barbero.id,
        inicio,
        fin,
        estado: EstadoCita.COMPLETADA,
        detalles: i % 4 === 0 ? 'Degradado medio con navaja' : null,
        precioTotal,
        montoAdelanto: adelanto,
        recordatorio24Enviado: true,
        recordatorio2Enviado: true,
        creadoEn: fechaEn(diasAtras - 1, 15, 0),
        detallesServicio: [
          {
            servicioId: usaCombo ? null : servicio.id,
            comboId: usaCombo ? combo.id : null,
            nombre: usaCombo ? combo.nombre : servicio.nombre,
            precioUnitario: precioTotal,
            duracionMinutos: duracion,
          } as DetalleCita,
        ],
      }),
    );

    const pagoAdelanto = await repoPagos.save(
      repoPagos.create({
        tipo: TipoPago.ADELANTO,
        metodo: MetodoPago.QR,
        monto: adelanto,
        estado: EstadoPago.CONFIRMADO,
        codigoReferencia: codigoSeed('ADL', i + 1),
        qrContenido: `ROYALBARBER|${codigoSeed('ADL', i + 1)}|BOB|${adelanto}`,
        sucursalId: sucursal.id,
        citaId: cita.id,
        cajaId: caja.id,
        confirmadoPorId: encargados[sucursalIdx].usuarioId ?? admin.id,
        confirmadoEn: fechaEn(diasAtras - 1, 16, 10),
        creadoEn: fechaEn(diasAtras - 1, 15, 10),
      }),
    );

    await repoMovCaja.save(
      repoMovCaja.create({
        cajaId: caja.id,
        tipo: TipoMovimientoCaja.INGRESO,
        concepto: `Adelanto QR ${codigoCita}`,
        monto: adelanto,
        metodo: MetodoPago.QR,
        pagoId: pagoAdelanto.id,
        usuarioId: encargados[sucursalIdx].usuarioId ?? admin.id,
        creadoEn: fechaEn(diasAtras - 1, 16, 10),
      }),
    );

    const canjePuntos = i % 5 === 0 ? 10 : 0;
    const descuentoPuntos = canjePuntos * 0.5;
    const totalAtencion = Math.max(0, redondearMonto(precioTotal - descuentoPuntos));
    const saldoCobrado = Math.max(0, redondearMonto(totalAtencion - adelanto));
    const metodoSaldo = i % 2 === 0 ? MetodoPago.EFECTIVO : MetodoPago.QR;

    const atencion = await repoAtenciones.save(
      repoAtenciones.create({
        citaId: cita.id,
        clienteId: cliente.id,
        barberoId: barbero.id,
        sucursalId: sucursal.id,
        inicio,
        fin,
        subtotal: precioTotal,
        descuento: descuentoPuntos,
        total: totalAtencion,
        estado: EstadoAtencion.PAGADA,
        creadoEn: inicio,
        detallesServicio: [
          {
            servicioId: usaCombo ? null : servicio.id,
            comboId: usaCombo ? combo.id : null,
            nombre: usaCombo ? combo.nombre : servicio.nombre,
            precioUnitario: precioTotal,
            descuento: 0,
            usaProductos: usaCombo ? true : servicio.usaProductos,
          } as DetalleAtencion,
        ],
      }),
    );

    if (saldoCobrado > 0) {
      const pagoAtencion = await repoPagos.save(
        repoPagos.create({
          tipo: TipoPago.ATENCION,
          metodo: metodoSaldo,
          monto: saldoCobrado,
          estado: EstadoPago.CONFIRMADO,
          codigoReferencia: codigoSeed('PAG', i + 1),
          sucursalId: sucursal.id,
          atencionId: atencion.id,
          cajaId: caja.id,
          confirmadoPorId: encargados[sucursalIdx].usuarioId ?? admin.id,
          confirmadoEn: fin,
          creadoEn: fin,
        }),
      );
      await repoMovCaja.save(
        repoMovCaja.create({
          cajaId: caja.id,
          tipo: TipoMovimientoCaja.INGRESO,
          concepto: `Cobro atención ${cliente.nombreCompleto}`,
          monto: saldoCobrado,
          metodo: metodoSaldo,
          pagoId: pagoAtencion.id,
          usuarioId: encargados[sucursalIdx].usuarioId ?? admin.id,
          creadoEn: fin,
        }),
      );
    }

    const porcentajeCom = (usaCombo ? true : servicio.usaProductos) ? 40 : 50;
    const montoCom = redondearMonto((totalAtencion * porcentajeCom) / 100);
    comisionesGeneradas.push(
      await repoComisiones.save(
        repoComisiones.create({
          empleadoId: barbero.id,
          sucursalId: sucursal.id,
          atencionId: atencion.id,
          concepto: usaCombo ? combo.nombre : servicio.nombre,
          montoBase: totalAtencion,
          porcentaje: porcentajeCom,
          monto: montoCom,
          creadoEn: fin,
        }),
      ),
    );

    const ganados = Math.max(1, Math.floor(totalAtencion / 10));
    await repoPuntos.save(
      repoPuntos.create({
        clienteId: cliente.id,
        tipo: TipoMovimientoPuntos.ACUMULACION,
        puntos: ganados,
        atencionId: atencion.id,
        descripcion: `Puntos por atención (${usaCombo ? combo.nombre : servicio.nombre})`,
        creadoEn: fin,
      }),
    );
    if (canjePuntos > 0) {
      await repoPuntos.save(
        repoPuntos.create({
          clienteId: cliente.id,
          tipo: TipoMovimientoPuntos.CANJE,
          puntos: -canjePuntos,
          atencionId: atencion.id,
          descripcion: `Canje en caja (-Bs ${descuentoPuntos.toFixed(2)})`,
          creadoEn: fin,
        }),
      );
    }
    visitasPorCliente.set(cliente.id, (visitasPorCliente.get(cliente.id) ?? 0) + 1);
    puntosPorCliente.set(cliente.id, Math.max(0, (puntosPorCliente.get(cliente.id) ?? 0) + ganados - canjePuntos));

    if (i < 38) {
      await repoValoraciones.save(
        repoValoraciones.create({
          atencionId: atencion.id,
          clienteId: cliente.id,
          puntuacion: i % 9 === 0 ? 4 : 5,
          comentario: COMENTARIOS_VALORACION[i % COMENTARIOS_VALORACION.length],
          creadoEn: fin,
        }),
      );
    }
  }

  // 14 citas CONFIRMADA (hoy y próximos 6 días) + 8 citas PENDIENTE + 8 citas CANCELADA/NO_SE_PRESENTO
  for (let i = 0; i < 30; i++) {
    const sucursalIdx = i % 2;
    const sucursal = sucursales[sucursalIdx];
    const barberosSucursal = barberos.filter((b) => b.sucursalId === sucursal.id);
    const barbero = barberosSucursal[i % barberosSucursal.length];
    const cliente = clientes[(i + 5) % clientesConCuenta.length];
    const servicio = servicios[(i + 2) % servicios.length];

    let estado = EstadoCita.CONFIRMADA;
    let diasOffset = i % 6;
    if (i >= 14 && i < 22) {
      estado = EstadoCita.PENDIENTE;
      diasOffset = 1 + (i % 3);
    } else if (i >= 22 && i < 27) {
      estado = EstadoCita.CANCELADA;
      diasOffset = -(i - 18);
    } else if (i >= 27) {
      estado = EstadoCita.NO_SE_PRESENTO;
      diasOffset = -(i - 20);
    }

    const horaCita = estado === EstadoCita.CONFIRMADA && diasOffset === 0 ? 18 + (i % 3) : 10 + (i % 8);
    const inicio = fechaEn(diasOffset, horaCita, 0);
    const fin = new Date(inicio.getTime() + servicio.duracionMinutos * 60_000);
    const adelanto = redondearMonto(servicio.precio * 0.3);
    const codigoCita = codigoSeed('CIT', 41 + i);

    const cita = await repoCitas.save(
      repoCitas.create({
        codigoReferencia: codigoCita,
        clienteId: cliente.id,
        sucursalId: sucursal.id,
        barberoId: barbero.id,
        inicio,
        fin,
        estado,
        precioTotal: servicio.precio,
        montoAdelanto: adelanto,
        expiraEn: estado === EstadoCita.PENDIENTE ? fechaEn(diasOffset, horaCita - 1, 0) : null,
        motivoCancelacion: estado === EstadoCita.CANCELADA ? MOTIVOS_CANCELACION[i % MOTIVOS_CANCELACION.length] : null,
        detallesServicio: [
          {
            servicioId: servicio.id,
            comboId: null,
            nombre: servicio.nombre,
            precioUnitario: servicio.precio,
            duracionMinutos: servicio.duracionMinutos,
          } as DetalleCita,
        ],
      }),
    );

    if (estado === EstadoCita.CONFIRMADA || estado === EstadoCita.PENDIENTE) {
      const pagado = estado === EstadoCita.CONFIRMADA;
      const pago = await repoPagos.save(
        repoPagos.create({
          tipo: TipoPago.ADELANTO,
          metodo: MetodoPago.QR,
          monto: adelanto,
          estado: pagado ? EstadoPago.CONFIRMADO : EstadoPago.PENDIENTE,
          codigoReferencia: codigoSeed('ADL', 41 + i),
          qrContenido: `ROYALBARBER|${codigoSeed('ADL', 41 + i)}|BOB|${adelanto}`,
          sucursalId: sucursal.id,
          citaId: cita.id,
          cajaId: pagado ? cajasHoy[sucursalIdx].id : null,
          confirmadoPorId: pagado ? (encargados[sucursalIdx].usuarioId ?? admin.id) : null,
          confirmadoEn: pagado ? new Date() : null,
        }),
      );
      if (pagado) {
        await repoMovCaja.save(
          repoMovCaja.create({
            cajaId: cajasHoy[sucursalIdx].id,
            tipo: TipoMovimientoCaja.INGRESO,
            concepto: `Adelanto QR ${codigoCita}`,
            monto: adelanto,
            metodo: MetodoPago.QR,
            pagoId: pago.id,
            usuarioId: encargados[sucursalIdx].usuarioId ?? admin.id,
          }),
        );
      }
    }
  }

  // 4. 18 Atenciones Walk-In PAGADA + 4 atenciones activas hoy (EN_CURSO / FINALIZADA)
  for (let i = 0; i < 22; i++) {
    const sucursalIdx = i % 2;
    const sucursal = sucursales[sucursalIdx];
    const barberosSucursal = barberos.filter((b) => b.sucursalId === sucursal.id);
    const barbero = barberosSucursal[i % barberosSucursal.length];
    const conCuenta = i % 3 !== 0;
    const cliente = conCuenta ? clientes[(i + 15) % clientes.length] : null;
    const servicio = servicios[(i + 3) % servicios.length];
    const esActiva = i >= 18;
    const diasAtras = esActiva ? 0 : -(1 + ((i * 2) % 28));
    const inicio = fechaEn(diasAtras, esActiva ? 10 + (i - 18) : 11 + (i % 7), 15);
    const fin = esActiva && i >= 20 ? null : new Date(inicio.getTime() + servicio.duracionMinutos * 60_000);
    const estado = !esActiva ? EstadoAtencion.PAGADA : i < 20 ? EstadoAtencion.FINALIZADA : EstadoAtencion.EN_CURSO;

    const atencion = await repoAtenciones.save(
      repoAtenciones.create({
        citaId: null,
        clienteId: cliente?.id ?? null,
        nombreClienteLibre: cliente ? null : `Cliente directo ${i + 1}`,
        barberoId: barbero.id,
        sucursalId: sucursal.id,
        inicio,
        fin,
        subtotal: servicio.precio,
        descuento: 0,
        total: servicio.precio,
        estado,
        creadoEn: inicio,
        detallesServicio: [
          {
            servicioId: servicio.id,
            comboId: null,
            nombre: servicio.nombre,
            precioUnitario: servicio.precio,
            descuento: 0,
            usaProductos: servicio.usaProductos,
          } as DetalleAtencion,
        ],
      }),
    );

    if (estado === EstadoAtencion.PAGADA && fin) {
      const caja = obtenerCajaPara(sucursalIdx, diasAtras);
      const metodo = i % 2 === 0 ? MetodoPago.EFECTIVO : MetodoPago.QR;
      const pago = await repoPagos.save(
        repoPagos.create({
          tipo: TipoPago.ATENCION,
          metodo,
          monto: servicio.precio,
          estado: EstadoPago.CONFIRMADO,
          codigoReferencia: codigoSeed('WLK', i + 1),
          sucursalId: sucursal.id,
          atencionId: atencion.id,
          cajaId: caja.id,
          confirmadoPorId: encargados[sucursalIdx].usuarioId ?? admin.id,
          confirmadoEn: fin,
          creadoEn: fin,
        }),
      );
      await repoMovCaja.save(
        repoMovCaja.create({
          cajaId: caja.id,
          tipo: TipoMovimientoCaja.INGRESO,
          concepto: `Atención sin cita (${servicio.nombre})`,
          monto: servicio.precio,
          metodo,
          pagoId: pago.id,
          usuarioId: encargados[sucursalIdx].usuarioId ?? admin.id,
          creadoEn: fin,
        }),
      );
      const porcentajeCom = servicio.usaProductos ? 40 : 50;
      comisionesGeneradas.push(
        await repoComisiones.save(
          repoComisiones.create({
            empleadoId: barbero.id,
            sucursalId: sucursal.id,
            atencionId: atencion.id,
            concepto: servicio.nombre,
            montoBase: servicio.precio,
            porcentaje: porcentajeCom,
            monto: redondearMonto((servicio.precio * porcentajeCom) / 100),
            creadoEn: fin,
          }),
        ),
      );
      if (cliente) {
        const ganados = Math.max(1, Math.floor(servicio.precio / 10));
        await repoPuntos.save(
          repoPuntos.create({
            clienteId: cliente.id,
            tipo: TipoMovimientoPuntos.ACUMULACION,
            puntos: ganados,
            atencionId: atencion.id,
            descripcion: `Puntos por atención walk-in`,
            creadoEn: fin,
          }),
        );
        visitasPorCliente.set(cliente.id, (visitasPorCliente.get(cliente.id) ?? 0) + 1);
        puntosPorCliente.set(cliente.id, (puntosPorCliente.get(cliente.id) ?? 0) + ganados);
      }
    }
  }

  // Actualizar puntos acumulados y bandera de cliente frecuente
  for (const cliente of clientes) {
    const puntos = puntosPorCliente.get(cliente.id) ?? 0;
    const visitas = visitasPorCliente.get(cliente.id) ?? 0;
    if (puntos > 0 || visitas >= 4) {
      await repoClientes.update(cliente.id, {
        puntos,
        esFrecuente: visitas >= 4,
      });
    }
  }

  // 5. Ventas directas de productos (36 ventas con detalle, inventario, pago, caja y comisión 10%)
  for (let i = 0; i < 36; i++) {
    const sucursalIdx = i % 2;
    const sucursal = sucursales[sucursalIdx];
    const barberosSucursal = barberos.filter((b) => b.sucursalId === sucursal.id);
    const vendedor = barberosSucursal[i % barberosSucursal.length];
    const cliente = i % 3 === 0 ? clientes[i % clientes.length] : null;
    const producto = productos[4 + (i % (productos.length - 4))];
    const cantidad = 1 + (i % 2);
    const subtotal = redondearMonto(producto.precioVenta * cantidad);
    const diasAtras = i < 4 ? 0 : -(1 + Math.floor(i * 1.1));
    const fechaVenta = fechaEn(diasAtras, 12 + (i % 6), 20);
    const caja = obtenerCajaPara(sucursalIdx, diasAtras);
    const metodo = i % 2 === 0 ? MetodoPago.EFECTIVO : MetodoPago.QR;

    const venta = await repoVentas.save(
      repoVentas.create({
        sucursalId: sucursal.id,
        clienteId: cliente?.id ?? null,
        vendedorId: vendedor.id,
        cajaId: caja.id,
        metodo,
        total: subtotal,
        creadoEn: fechaVenta,
        detalles: [
          {
            productoId: producto.id,
            cantidad,
            precioUnitario: producto.precioVenta,
            subtotal,
          } as DetalleVenta,
        ],
      }),
    );

    const stock = await repoStock.findOne({ where: { productoId: producto.id, sucursalId: sucursal.id } });
    const saldo = Math.max(0, (stock?.cantidad ?? 20) - cantidad);
    if (stock) {
      await repoStock.update(stock.id, { cantidad: saldo });
    }
    await repoMovInv.save(
      repoMovInv.create({
        productoId: producto.id,
        sucursalId: sucursal.id,
        tipo: TipoMovimientoInventario.SALIDA,
        cantidad: -cantidad,
        saldoResultante: saldo,
        motivo: `Venta de mostrador (${producto.nombre})`,
        referencia: codigoSeed('VTA', i + 1),
        usuarioId: vendedor.usuarioId ?? admin.id,
        creadoEn: fechaVenta,
      }),
    );

    const pago = await repoPagos.save(
      repoPagos.create({
        tipo: TipoPago.VENTA,
        metodo,
        monto: subtotal,
        estado: EstadoPago.CONFIRMADO,
        codigoReferencia: codigoSeed('VTA', i + 1),
        sucursalId: sucursal.id,
        ventaId: venta.id,
        cajaId: caja.id,
        confirmadoPorId: encargados[sucursalIdx].usuarioId ?? admin.id,
        confirmadoEn: fechaVenta,
        observacion: `Venta ${producto.nombre} x${cantidad}`,
        creadoEn: fechaVenta,
      }),
    );

    await repoMovCaja.save(
      repoMovCaja.create({
        cajaId: caja.id,
        tipo: TipoMovimientoCaja.INGRESO,
        concepto: `Venta ${producto.nombre} x${cantidad}`,
        monto: subtotal,
        metodo,
        pagoId: pago.id,
        usuarioId: encargados[sucursalIdx].usuarioId ?? admin.id,
        creadoEn: fechaVenta,
      }),
    );

    comisionesGeneradas.push(
      await repoComisiones.save(
        repoComisiones.create({
          empleadoId: vendedor.id,
          sucursalId: sucursal.id,
          ventaId: venta.id,
          concepto: `Venta ${producto.nombre} x${cantidad}`,
          montoBase: subtotal,
          porcentaje: 10,
          monto: redondearMonto(subtotal * 0.1),
          creadoEn: fechaVenta,
        }),
      ),
    );
  }

  // 6. Liquidaciones de comisiones (32 liquidaciones: ~22 pagadas y ~10 pendientes, dejando también comisiones sin liquidar)
  const comisionesPorEmpleado = new Map<string, Comision[]>();
  for (const com of comisionesGeneradas) {
    const lista = comisionesPorEmpleado.get(com.empleadoId) ?? [];
    lista.push(com);
    comisionesPorEmpleado.set(com.empleadoId, lista);
  }

  let liquidacionesCreadas = 0;
  for (let ronda = 0; ronda < 4; ronda++) {
    for (let bIdx = 0; bIdx < barberos.length; bIdx++) {
      if (liquidacionesCreadas >= 32) break;
      const barbero = barberos[bIdx];
      const lista = comisionesPorEmpleado.get(barbero.id) ?? [];
      // Tomar hasta 2 comisiones por liquidación (dejando las últimas sin liquidar para probar en UI)
      const inicioSlice = ronda * 2;
      const bloque = lista.slice(inicioSlice, inicioSlice + 2);
      const montoTotal =
        bloque.length > 0
          ? redondearMonto(bloque.reduce((s, c) => s + Number(c.monto), 0))
          : redondearMonto(85 + ((ronda * 20 + bIdx * 15) % 120));
      const periodoInicio = fechaTexto(-(36 - ronda * 7));
      const periodoFin = fechaTexto(-(30 - ronda * 7));
      const pagada = liquidacionesCreadas < 22;

      const liq = await repoLiquidaciones.save(
        repoLiquidaciones.create({
          empleadoId: barbero.id,
          periodoInicio,
          periodoFin,
          total: montoTotal,
          pagadaEn: pagada ? fechaEn(-(29 - ronda * 7), 18, 0) : null,
        }),
      );
      if (bloque.length > 0) {
        for (const c of bloque) {
          await repoComisiones.update(c.id, { liquidacionId: liq.id });
        }
      }
      liquidacionesCreadas++;
    }
  }

  // 7. Notificaciones (36) y Auditoría histórica (36 registros)
  const usuariosNotif = [admin, ...encargados.map((e) => ({ id: e.usuarioId ?? admin.id })), ...barberos.map((b) => ({ id: b.usuarioId ?? admin.id }))];
  for (let i = 0; i < 36; i++) {
    const destinatario = usuariosNotif[i % usuariosNotif.length];
    await repoNotif.save(
      repoNotif.create({
        usuarioId: destinatario.id,
        canal: i % 3 === 0 ? CanalNotificacion.EMAIL : CanalNotificacion.SISTEMA,
        tipo: i % 4 === 0 ? 'STOCK_BAJO' : i % 4 === 1 ? 'CITA_CONFIRMADA' : i % 4 === 2 ? 'PAGO_PENDIENTE' : 'RECORDATORIO',
        titulo: i % 4 === 0 ? 'Alerta de stock bajo' : i % 4 === 1 ? 'Cita confirmada' : i % 4 === 2 ? 'Pago QR confirmado' : 'Recordatorio de agenda',
        mensaje: `Notificación operativa #${i + 1} generada para seguimiento del sistema.`,
        enviadaEn: fechaEn(-(35 - i), 9, 30),
        leidaEn: i < 26 ? fechaEn(-(35 - i), 10, 15) : null,
      }),
    );
  }

  for (let i = 0; i < 36; i++) {
    const tipoEvento = i % 5 === 0 ? 'INGRESO' : i % 5 === 1 ? 'SALIDA' : 'ACCION';
    const usuarioNombre = i % 3 === 0 ? 'admin' : i % 3 === 1 ? 'encargado.senkata' : 'encargado.villaadela';
    await repoAuditoria.save(
      repoAuditoria.create({
        usuarioId: admin.id,
        usuarioNombre,
        tipoEvento,
        accion: 'POST',
        entidad: tipoEvento === 'ACCION' ? (i % 2 === 0 ? 'Pagos' : 'Atenciones') : 'Autenticacion',
        ruta:
          tipoEvento === 'INGRESO'
            ? '/api/v1/autenticacion/iniciar-sesion'
            : tipoEvento === 'SALIDA'
              ? '/api/v1/autenticacion/cerrar-sesion'
              : '/api/v1/atenciones',
        datos: { evento: tipoEvento, referencia: codigoSeed('AUD', i + 1) },
        ip: `192.168.1.${10 + (i % 30)}`,
        navegador: NAVEGADORES_DEMO[i % NAVEGADORES_DEMO.length],
        codigoEstado: tipoEvento === 'SALIDA' ? 204 : 200,
        fecha: fechaEn(-(35 - i), 8 + (i % 10), i % 55),
      }),
    );
  }
}
