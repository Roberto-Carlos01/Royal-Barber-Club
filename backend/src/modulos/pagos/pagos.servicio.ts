import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Brackets, DataSource, EntityManager, Repository } from 'typeorm';
import { Pago } from './entidades/pago.entidad';
import { Cita } from '../citas/entidades/cita.entidad';
import { PROVEEDOR_PAGO, ProveedorPago } from './proveedores/proveedor-pago.interface';
import { CajasServicio } from '../cajas/cajas.servicio';
import { ConfirmarPagoDto, FiltroPagosDto } from './dto/pago.dto';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { EstadoPago, MetodoPago, TipoMovimientoCaja, TipoPago } from '../../comun/enumeraciones/finanzas.enum';
import { EstadoCita } from '../../comun/enumeraciones/agenda.enum';
import { generarCodigoReferencia } from '../../comun/utilidades/codigo';
import { resolverSucursal, verificarAccesoSucursal } from '../../comun/utilidades/alcance-sucursal';
import { finDelDia, inicioDelDia } from '../../comun/utilidades/fechas';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';
import { EVENTOS } from '../../comun/eventos/eventos-dominio';

export interface DatosPagoDirecto {
  tipo: TipoPago;
  metodo: MetodoPago;
  monto: number;
  sucursalId: string;
  concepto: string;
  usuarioId: string;
  atencionId?: string | null;
  ventaId?: string | null;
  idLocal?: string | null;
}

@Injectable()
export class PagosServicio {
  constructor(
    @InjectRepository(Pago)
    private readonly pagos: Repository<Pago>,
    @Inject(PROVEEDOR_PAGO)
    private readonly proveedor: ProveedorPago,
    private readonly cajas: CajasServicio,
    private readonly eventos: EventEmitter2,
    private readonly fuenteDatos: DataSource,
  ) {}

  async crearAdelanto(gestor: EntityManager, cita: Cita) {
    const codigoReferencia = generarCodigoReferencia('ADL');
    const qr = await this.proveedor.generarQr(cita.montoAdelanto, codigoReferencia, `Adelanto reserva ${cita.codigoReferencia}`);
    const repositorio = gestor.getRepository(Pago);
    const pago = await repositorio.save(
      repositorio.create({
        tipo: TipoPago.ADELANTO,
        metodo: MetodoPago.QR,
        monto: cita.montoAdelanto,
        estado: EstadoPago.PENDIENTE,
        codigoReferencia,
        qrContenido: qr.contenido,
        sucursalId: cita.sucursalId,
        citaId: cita.id,
      }),
    );
    return { id: pago.id, codigoReferencia, monto: pago.monto, qrImagenBase64: qr.imagenBase64, estado: pago.estado };
  }

  async registrarPagoDirecto(gestor: EntityManager, datos: DatosPagoDirecto) {
    const repositorio = gestor.getRepository(Pago);
    const pago = await repositorio.save(
      repositorio.create({
        tipo: datos.tipo,
        metodo: datos.metodo,
        monto: datos.monto,
        estado: EstadoPago.CONFIRMADO,
        codigoReferencia: generarCodigoReferencia(datos.tipo === TipoPago.VENTA ? 'VTA' : 'ATN'),
        sucursalId: datos.sucursalId,
        atencionId: datos.atencionId ?? null,
        ventaId: datos.ventaId ?? null,
        confirmadoPorId: datos.usuarioId,
        confirmadoEn: new Date(),
      }),
    );
    const caja = await this.cajas.registrarMovimiento(gestor, {
      sucursalId: datos.sucursalId,
      tipo: TipoMovimientoCaja.INGRESO,
      concepto: datos.concepto,
      monto: datos.monto,
      metodo: datos.metodo,
      pagoId: pago.id,
      usuarioId: datos.usuarioId,
      idLocal: datos.idLocal ?? null,
    });
    if (caja) {
      await repositorio.update(pago.id, { cajaId: caja.id });
    }
    return pago;
  }

  async listar(filtro: FiltroPagosDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.pagos
      .createQueryBuilder('pago')
      .leftJoinAndSelect('pago.cita', 'cita')
      .leftJoinAndSelect('cita.cliente', 'cliente')
      .leftJoinAndSelect('cita.barbero', 'barbero')
      .leftJoinAndSelect('pago.sucursal', 'sucursal')
      .orderBy('pago.creadoEn', 'DESC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('pago.sucursalId = :sucursalId', { sucursalId });
    }
    if (filtro.estado) {
      consulta.andWhere('pago.estado = :estado', { estado: filtro.estado });
    }
    if (filtro.tipo) {
      consulta.andWhere('pago.tipo = :tipo', { tipo: filtro.tipo });
    }
    if (filtro.metodo) {
      consulta.andWhere('pago.metodo = :metodo', { metodo: filtro.metodo });
    }
    if (filtro.desde) {
      consulta.andWhere('pago.creadoEn >= :desde', { desde: inicioDelDia(filtro.desde) });
    }
    if (filtro.hasta) {
      consulta.andWhere('pago.creadoEn <= :hasta', { hasta: finDelDia(filtro.hasta) });
    }
    if (filtro.buscar) {
      consulta.andWhere(
        new Brackets((condicion) =>
          condicion
            .where('pago.codigoReferencia ILIKE :buscar', { buscar: `%${filtro.buscar}%` })
            .orWhere('cita.codigoReferencia ILIKE :buscar', { buscar: `%${filtro.buscar}%` })
            .orWhere('cliente.nombreCompleto ILIKE :buscar', { buscar: `%${filtro.buscar}%` }),
        ),
      );
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async obtenerPorReferencia(codigo: string, usuario: UsuarioSesion) {
    const pago = await this.pagos.findOne({
      where: { codigoReferencia: codigo.toUpperCase() },
      relations: { cita: { cliente: true, barbero: true }, sucursal: true },
    });
    if (!pago) {
      throw new NotFoundException('No existe un pago con esa referencia');
    }
    verificarAccesoSucursal(usuario, pago.sucursalId);
    return pago;
  }

  async qrDeCita(citaId: string) {
    const pago = await this.pagos.findOne({
      where: { citaId, tipo: TipoPago.ADELANTO },
      order: { creadoEn: 'DESC' },
    });
    if (!pago) {
      return null;
    }
    const qr = await this.proveedor.generarQr(pago.monto, pago.codigoReferencia, 'Adelanto de reserva');
    return { id: pago.id, codigoReferencia: pago.codigoReferencia, monto: pago.monto, estado: pago.estado, qrImagenBase64: qr.imagenBase64 };
  }

  async confirmar(id: string, dto: ConfirmarPagoDto, usuario: UsuarioSesion) {
    const resultado = await this.fuenteDatos.transaction(async (gestor) => {
      const pago = await gestor.getRepository(Pago).findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!pago) {
        throw new NotFoundException('Pago no encontrado');
      }
      verificarAccesoSucursal(usuario, pago.sucursalId);
      if (pago.estado !== EstadoPago.PENDIENTE) {
        throw new BadRequestException('El pago ya fue procesado');
      }
      const cita = pago.citaId ? await gestor.getRepository(Cita).findOne({ where: { id: pago.citaId } }) : null;
      if (cita && cita.estado !== EstadoCita.PENDIENTE) {
        throw new BadRequestException('La reserva asociada ya no está pendiente (pudo haber expirado o sido cancelada)');
      }
      pago.estado = EstadoPago.CONFIRMADO;
      pago.confirmadoPorId = usuario.id;
      pago.confirmadoEn = new Date();
      pago.observacion = dto.observacion ?? null;
      const caja = await this.cajas.registrarMovimiento(
        gestor,
        {
          sucursalId: pago.sucursalId,
          tipo: TipoMovimientoCaja.INGRESO,
          concepto: `Adelanto reserva ${cita?.codigoReferencia ?? pago.codigoReferencia}`,
          monto: pago.monto,
          metodo: pago.metodo,
          pagoId: pago.id,
          usuarioId: usuario.id,
        },
        false,
      );
      pago.cajaId = caja?.id ?? null;
      await gestor.getRepository(Pago).save(pago);
      if (cita) {
        cita.estado = EstadoCita.CONFIRMADA;
        cita.expiraEn = null;
        await gestor.getRepository(Cita).save(cita);
      }
      return { pago, cita };
    });
    if (resultado.cita) {
      this.eventos.emit(EVENTOS.CITA_CONFIRMADA, { citaId: resultado.cita.id, sucursalId: resultado.cita.sucursalId });
    }
    return resultado.pago;
  }

  async rechazar(id: string, motivo: string, usuario: UsuarioSesion) {
    const resultado = await this.fuenteDatos.transaction(async (gestor) => {
      const pago = await gestor.getRepository(Pago).findOne({ where: { id } });
      if (!pago) {
        throw new NotFoundException('Pago no encontrado');
      }
      verificarAccesoSucursal(usuario, pago.sucursalId);
      if (pago.estado !== EstadoPago.PENDIENTE) {
        throw new BadRequestException('El pago ya fue procesado');
      }
      pago.estado = EstadoPago.RECHAZADO;
      pago.observacion = motivo;
      pago.confirmadoPorId = usuario.id;
      pago.confirmadoEn = new Date();
      await gestor.getRepository(Pago).save(pago);
      const cita = pago.citaId ? await gestor.getRepository(Cita).findOne({ where: { id: pago.citaId } }) : null;
      if (cita && cita.estado === EstadoCita.PENDIENTE) {
        cita.estado = EstadoCita.CANCELADA;
        cita.motivoCancelacion = `Pago de adelanto rechazado: ${motivo}`.slice(0, 300);
        await gestor.getRepository(Cita).save(cita);
      }
      return { pago, cita };
    });
    if (resultado.cita) {
      this.eventos.emit(EVENTOS.CITA_CANCELADA, { citaId: resultado.cita.id, sucursalId: resultado.cita.sucursalId });
    }
    return resultado.pago;
  }

  async adelantoConfirmado(gestor: EntityManager, citaId: string) {
    const pago = await gestor
      .getRepository(Pago)
      .findOne({ where: { citaId, tipo: TipoPago.ADELANTO, estado: EstadoPago.CONFIRMADO } });
    return pago?.monto ?? 0;
  }
}
