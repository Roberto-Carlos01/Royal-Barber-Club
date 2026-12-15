import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Between, Brackets, DataSource, EntityManager, In, LessThan, Repository } from 'typeorm';
import { Cita } from './entidades/cita.entidad';
import { DetalleCita } from './entidades/detalle-cita.entidad';
import { Pago } from '../pagos/entidades/pago.entidad';
import { CancelarCitaDto, CrearCitaDto, FiltroCitasDto, ReprogramarCitaDto } from './dto/cita.dto';
import { CatalogoServicio } from '../catalogo/catalogo.servicio';
import { DisponibilidadServicio } from '../agenda/disponibilidad.servicio';
import { PagosServicio } from '../pagos/pagos.servicio';
import { ConfiguracionNegocioServicio } from '../configuracion-negocio/configuracion-negocio.servicio';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { EstadoCita } from '../../comun/enumeraciones/agenda.enum';
import { EstadoPago, TipoPago } from '../../comun/enumeraciones/finanzas.enum';
import { calcularPorcentaje } from '../../comun/utilidades/monto';
import { generarCodigoReferencia } from '../../comun/utilidades/codigo';
import { resolverSucursal, verificarAccesoSucursal } from '../../comun/utilidades/alcance-sucursal';
import { finDelDia, inicioDelDia } from '../../comun/utilidades/fechas';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';
import { EVENTOS } from '../../comun/eventos/eventos-dominio';

const MINUTO = 60000;

@Injectable()
export class CitasServicio {
  constructor(
    @InjectRepository(Cita)
    private readonly citas: Repository<Cita>,
    private readonly catalogo: CatalogoServicio,
    private readonly disponibilidad: DisponibilidadServicio,
    private readonly pagos: PagosServicio,
    private readonly configuracion: ConfiguracionNegocioServicio,
    private readonly eventos: EventEmitter2,
    private readonly fuenteDatos: DataSource,
  ) {}

  async crear(dto: CrearCitaDto, usuario: UsuarioSesion) {
    const esCliente = usuario.rol === Rol.CLIENTE;
    const clienteId = esCliente ? usuario.clienteId : dto.clienteId;
    if (!clienteId) {
      throw new BadRequestException(esCliente ? 'Su cuenta no tiene un perfil de cliente' : 'Debe indicar el cliente');
    }
    if (!esCliente) {
      verificarAccesoSucursal(usuario, dto.sucursalId);
    }
    const inicio = new Date(dto.inicio);
    if (inicio.getTime() <= Date.now()) {
      throw new BadRequestException('La fecha y hora de la cita debe ser futura');
    }
    const cotizacion = await this.catalogo.cotizar(dto.serviciosIds, dto.combosIds);
    const sinAdelanto = !esCliente && dto.sinAdelanto === true;

    const resultado = await this.fuenteDatos.transaction(async (gestor) => {
      const barberoId = dto.barberoId ?? (await this.disponibilidad.asignarBarbero(dto.sucursalId, inicio, cotizacion.duracionTotal));
      await this.bloquearBarbero(gestor, barberoId);
      await this.disponibilidad.verificarDisponible(barberoId, dto.sucursalId, inicio, cotizacion.duracionTotal);
      const montoAdelanto = sinAdelanto
        ? 0
        : calcularPorcentaje(cotizacion.total, this.configuracion.obtenerNumero('porcentajeAdelanto'));
      const repositorio = gestor.getRepository(Cita);
      const cita = await repositorio.save(
        repositorio.create({
          codigoReferencia: generarCodigoReferencia('CITA'),
          clienteId,
          sucursalId: dto.sucursalId,
          barberoId,
          inicio,
          fin: new Date(inicio.getTime() + cotizacion.duracionTotal * MINUTO),
          estado: sinAdelanto || montoAdelanto === 0 ? EstadoCita.CONFIRMADA : EstadoCita.PENDIENTE,
          detalles: dto.detalles ?? null,
          precioTotal: cotizacion.total,
          montoAdelanto,
          expiraEn:
            sinAdelanto || montoAdelanto === 0
              ? null
              : new Date(Date.now() + this.configuracion.obtenerNumero('minutosExpiracionReserva') * MINUTO),
          detallesServicio: cotizacion.items.map((item) =>
            gestor.getRepository(DetalleCita).create({
              servicioId: item.servicioId,
              comboId: item.comboId,
              nombre: item.nombre,
              precioUnitario: item.precioUnitario,
              duracionMinutos: item.duracionMinutos,
            }),
          ),
        }),
      );
      const pago = cita.estado === EstadoCita.PENDIENTE ? await this.pagos.crearAdelanto(gestor, cita) : null;
      return { cita, pago };
    });

    this.eventos.emit(EVENTOS.CITA_CREADA, { citaId: resultado.cita.id, sucursalId: resultado.cita.sucursalId });
    return { ...(await this.obtenerDetalle(resultado.cita.id)), pago: resultado.pago };
  }

  async listar(filtro: FiltroCitasDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.consultaBase()
      .orderBy('cita.inicio', filtro.orden)
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('cita.sucursalId = :sucursalId', { sucursalId });
    }
    const barberoId = usuario.rol === Rol.BARBERO ? usuario.empleadoId : filtro.barberoId;
    if (barberoId) {
      consulta.andWhere('cita.barberoId = :barberoId', { barberoId });
    }
    if (filtro.clienteId) {
      consulta.andWhere('cita.clienteId = :clienteId', { clienteId: filtro.clienteId });
    }
    if (filtro.estados?.length) {
      consulta.andWhere('cita.estado IN (:...estados)', { estados: filtro.estados });
    }
    if (filtro.desde) {
      consulta.andWhere('cita.inicio >= :desde', { desde: inicioDelDia(filtro.desde) });
    }
    if (filtro.hasta) {
      consulta.andWhere('cita.inicio <= :hasta', { hasta: finDelDia(filtro.hasta) });
    }
    if (filtro.buscar) {
      consulta.andWhere(
        new Brackets((condicion) =>
          condicion
            .where('cita.codigoReferencia ILIKE :buscar', { buscar: `%${filtro.buscar}%` })
            .orWhere('cliente.nombreCompleto ILIKE :buscar', { buscar: `%${filtro.buscar}%` }),
        ),
      );
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async listarDeCliente(usuario: UsuarioSesion, filtro: FiltroCitasDto) {
    if (!usuario.clienteId) {
      throw new ForbiddenException('Su cuenta no tiene un perfil de cliente');
    }
    const consulta = this.consultaBase()
      .where('cita.clienteId = :clienteId', { clienteId: usuario.clienteId })
      .orderBy('cita.inicio', 'DESC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (filtro.estados?.length) {
      consulta.andWhere('cita.estado IN (:...estados)', { estados: filtro.estados });
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async obtener(id: string, usuario: UsuarioSesion) {
    const cita = await this.obtenerDetalle(id);
    this.verificarAcceso(cita, usuario);
    const pago = cita.estado === EstadoCita.PENDIENTE ? await this.pagos.qrDeCita(cita.id) : null;
    const politica = this.politicaCambio(cita);
    return { ...cita, pago, ...politica };
  }

  async reprogramar(id: string, dto: ReprogramarCitaDto, usuario: UsuarioSesion) {
    const cita = await this.obtenerDetalle(id);
    this.verificarAcceso(cita, usuario);
    this.verificarModificable(cita, usuario);
    const inicio = new Date(dto.inicio);
    if (inicio.getTime() <= Date.now()) {
      throw new BadRequestException('La nueva fecha debe ser futura');
    }
    const duracion = cita.detallesServicio.reduce((suma, detalle) => suma + detalle.duracionMinutos, 0);
    const barberoId = dto.barberoId ?? cita.barberoId;
    await this.fuenteDatos.transaction(async (gestor) => {
      await this.bloquearBarbero(gestor, barberoId);
      await this.disponibilidad.verificarDisponible(barberoId, cita.sucursalId, inicio, duracion, cita.id);
      await gestor.getRepository(Cita).update(cita.id, {
        inicio,
        fin: new Date(inicio.getTime() + duracion * MINUTO),
        barberoId,
        recordatorio24Enviado: false,
        recordatorio2Enviado: false,
      });
    });
    this.eventos.emit(EVENTOS.CITA_ACTUALIZADA, { citaId: cita.id, sucursalId: cita.sucursalId });
    return this.obtener(cita.id, usuario);
  }

  async cancelar(id: string, dto: CancelarCitaDto, usuario: UsuarioSesion) {
    const cita = await this.obtenerDetalle(id);
    this.verificarAcceso(cita, usuario);
    this.verificarModificable(cita, usuario);
    const { dentroDePlazo } = this.politicaCambio(cita);
    await this.fuenteDatos.transaction(async (gestor) => {
      await gestor.getRepository(Cita).update(cita.id, {
        estado: EstadoCita.CANCELADA,
        motivoCancelacion: dto.motivo,
      });
      await gestor
        .getRepository(Pago)
        .update(
          { citaId: cita.id, tipo: TipoPago.ADELANTO, estado: EstadoPago.PENDIENTE },
          { estado: EstadoPago.RECHAZADO, observacion: 'Reserva cancelada' },
        );
    });
    this.eventos.emit(EVENTOS.CITA_CANCELADA, { citaId: cita.id, sucursalId: cita.sucursalId });
    const adelantoPagado = await this.pagos.adelantoConfirmado(this.fuenteDatos.manager, cita.id);
    return {
      mensaje: 'Cita cancelada',
      adelantoPagado,
      adelantoReembolsable: adelantoPagado > 0 && dentroDePlazo,
    };
  }

  async marcarNoSePresento(id: string, usuario: UsuarioSesion) {
    const cita = await this.obtenerDetalle(id);
    this.verificarAcceso(cita, usuario);
    if (cita.estado !== EstadoCita.CONFIRMADA) {
      throw new BadRequestException('Solo las citas confirmadas pueden marcarse como no presentadas');
    }
    if (cita.inicio.getTime() > Date.now()) {
      throw new BadRequestException('La cita aún no ha comenzado');
    }
    await this.citas.update(cita.id, { estado: EstadoCita.NO_SE_PRESENTO });
    this.eventos.emit(EVENTOS.CITA_ACTUALIZADA, { citaId: cita.id, sucursalId: cita.sucursalId });
    return { mensaje: 'Cita marcada como no presentada. El adelanto queda retenido.' };
  }

  async completar(gestor: EntityManager, citaId: string) {
    await gestor.getRepository(Cita).update(citaId, { estado: EstadoCita.COMPLETADA });
  }

  async expirarReservasPendientes() {
    const vencidas = await this.citas.find({
      where: { estado: EstadoCita.PENDIENTE, expiraEn: LessThan(new Date()) },
    });
    for (const cita of vencidas) {
      await this.fuenteDatos.transaction(async (gestor) => {
        await gestor.getRepository(Cita).update(cita.id, {
          estado: EstadoCita.CANCELADA,
          motivoCancelacion: 'Reserva expirada por falta de pago del adelanto',
        });
        await gestor
          .getRepository(Pago)
          .update(
            { citaId: cita.id, estado: EstadoPago.PENDIENTE },
            { estado: EstadoPago.RECHAZADO, observacion: 'Plazo de pago vencido' },
          );
      });
      this.eventos.emit(EVENTOS.CITA_CANCELADA, { citaId: cita.id, sucursalId: cita.sucursalId });
    }
    return vencidas.length;
  }

  citasParaRecordatorio(horas: number, campo: 'recordatorio24Enviado' | 'recordatorio2Enviado') {
    const limite = new Date(Date.now() + horas * 3600000);
    return this.citas.find({
      where: { estado: EstadoCita.CONFIRMADA, inicio: LessThan(limite), [campo]: false },
      relations: { cliente: true, sucursal: true, barbero: true },
    });
  }

  async marcarRecordatorio(id: string, campo: 'recordatorio24Enviado' | 'recordatorio2Enviado') {
    await this.citas.update(id, { [campo]: true });
  }

  async citasDelDiaParaBarbero(barberoId: string, fecha: string) {
    return this.citas.find({
      where: {
        barberoId,
        estado: In([EstadoCita.CONFIRMADA, EstadoCita.PENDIENTE]),
        inicio: Between(inicioDelDia(fecha), finDelDia(fecha)),
      },
      relations: { cliente: true, detallesServicio: true },
      order: { inicio: 'ASC' },
    });
  }

  async obtenerDetalle(id: string) {
    const cita = await this.consultaBase().where('cita.id = :id', { id }).getOne();
    if (!cita) {
      throw new NotFoundException('Cita no encontrada');
    }
    return cita;
  }

  private consultaBase() {
    return this.citas
      .createQueryBuilder('cita')
      .innerJoinAndSelect('cita.cliente', 'cliente')
      .innerJoinAndSelect('cita.barbero', 'barbero')
      .innerJoinAndSelect('cita.sucursal', 'sucursal')
      .leftJoinAndSelect('cita.detallesServicio', 'detalle');
  }

  private verificarAcceso(cita: Cita, usuario: UsuarioSesion) {
    if (usuario.rol === Rol.CLIENTE) {
      if (cita.clienteId !== usuario.clienteId) {
        throw new ForbiddenException('No puede acceder a esta cita');
      }
      return;
    }
    if (usuario.rol === Rol.BARBERO && cita.barberoId !== usuario.empleadoId) {
      throw new ForbiddenException('Solo puede acceder a sus propias citas');
    }
    verificarAccesoSucursal(usuario, cita.sucursalId);
  }

  private verificarModificable(cita: Cita, usuario: UsuarioSesion) {
    if (![EstadoCita.PENDIENTE, EstadoCita.CONFIRMADA].includes(cita.estado)) {
      throw new BadRequestException('La cita ya no puede modificarse');
    }
    if (usuario.rol === Rol.CLIENTE && !this.politicaCambio(cita).dentroDePlazo) {
      throw new BadRequestException(
        `Solo puede modificar o cancelar su cita con al menos ${this.configuracion.obtenerNumero('horasMinimasCancelacion')} horas de anticipación`,
      );
    }
  }

  private politicaCambio(cita: Cita) {
    const horasMinimas = this.configuracion.obtenerNumero('horasMinimasCancelacion');
    const limite = new Date(cita.inicio.getTime() - horasMinimas * 3600000);
    return { horasMinimasCancelacion: horasMinimas, limiteCambios: limite, dentroDePlazo: Date.now() <= limite.getTime() };
  }

  private async bloquearBarbero(gestor: EntityManager, barberoId: string) {
    await gestor.query('SELECT pg_advisory_xact_lock(hashtext($1))', [barberoId]);
  }
}
