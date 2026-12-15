import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Brackets, DataSource, EntityManager, Repository } from 'typeorm';
import { Atencion } from './entidades/atencion.entidad';
import { DetalleAtencion } from './entidades/detalle-atencion.entidad';
import { Valoracion } from './entidades/valoracion.entidad';
import { Cita } from '../citas/entidades/cita.entidad';
import { Empleado } from '../empleados/entidades/empleado.entidad';
import { Cliente } from '../clientes/entidades/cliente.entidad';
import {
  ActualizarAtencionDto,
  CobrarAtencionDto,
  CrearAtencionDto,
  FiltroAtencionesDto,
  ValorarAtencionDto,
} from './dto/atencion.dto';
import { CatalogoServicio, Cotizacion } from '../catalogo/catalogo.servicio';
import { PagosServicio } from '../pagos/pagos.servicio';
import { ComisionesServicio } from '../comisiones/comisiones.servicio';
import { FidelidadServicio } from '../clientes/fidelidad.servicio';
import { VentasServicio } from '../ventas/ventas.servicio';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { EstadoAtencion, EstadoCita } from '../../comun/enumeraciones/agenda.enum';
import { TipoPago } from '../../comun/enumeraciones/finanzas.enum';
import { resolverSucursal, verificarAccesoSucursal } from '../../comun/utilidades/alcance-sucursal';
import { finDelDia, inicioDelDia } from '../../comun/utilidades/fechas';
import { redondear } from '../../comun/utilidades/monto';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';
import { EVENTOS } from '../../comun/eventos/eventos-dominio';

@Injectable()
export class AtencionesServicio {
  constructor(
    @InjectRepository(Atencion)
    private readonly atenciones: Repository<Atencion>,
    @InjectRepository(Valoracion)
    private readonly valoraciones: Repository<Valoracion>,
    private readonly catalogo: CatalogoServicio,
    private readonly pagos: PagosServicio,
    private readonly comisiones: ComisionesServicio,
    private readonly fidelidad: FidelidadServicio,
    private readonly ventas: VentasServicio,
    private readonly eventos: EventEmitter2,
    private readonly fuenteDatos: DataSource,
  ) {}

  async crear(dto: CrearAtencionDto, usuario: UsuarioSesion) {
    if (dto.idLocal) {
      const existente = await this.atenciones.findOne({ where: { idLocal: dto.idLocal } });
      if (existente) {
        return this.obtener(existente.id, usuario);
      }
    }
    const barbero = await this.resolverBarbero(dto.barberoId, usuario);
    let clienteId = dto.clienteId ?? null;
    let serviciosIds = dto.serviciosIds ?? [];
    let combosIds = dto.combosIds ?? [];
    let cita: Cita | null = null;

    if (dto.citaId) {
      cita = await this.fuenteDatos.getRepository(Cita).findOne({
        where: { id: dto.citaId },
        relations: { detallesServicio: true },
      });
      if (!cita) {
        throw new NotFoundException('Cita no encontrada');
      }
      if (cita.estado !== EstadoCita.CONFIRMADA) {
        throw new BadRequestException('Solo se puede atender una cita confirmada');
      }
      if (cita.sucursalId !== barbero.sucursalId) {
        throw new BadRequestException('La cita pertenece a otra sucursal');
      }
      const yaAtendida = await this.atenciones.findOne({ where: { citaId: cita.id } });
      if (yaAtendida) {
        throw new ConflictException('La cita ya tiene una atención registrada');
      }
      clienteId = cita.clienteId;
      if (serviciosIds.length === 0 && combosIds.length === 0) {
        serviciosIds = cita.detallesServicio.filter((d) => d.servicioId).map((d) => d.servicioId as string);
        combosIds = cita.detallesServicio.filter((d) => d.comboId).map((d) => d.comboId as string);
      }
    }
    if (!clienteId && !dto.nombreClienteLibre) {
      throw new BadRequestException('Debe indicar el cliente o su nombre');
    }
    if (clienteId) {
      const existeCliente = await this.fuenteDatos.getRepository(Cliente).exists({ where: { id: clienteId } });
      if (!existeCliente) {
        throw new BadRequestException('El cliente no existe');
      }
    }
    const cotizacion = await this.catalogo.cotizar(serviciosIds, combosIds);
    const atencion = this.atenciones.create({
      citaId: cita?.id ?? null,
      clienteId,
      nombreClienteLibre: clienteId ? null : dto.nombreClienteLibre,
      barberoId: barbero.id,
      sucursalId: barbero.sucursalId,
      inicio: new Date(),
      detalles: dto.detalles ?? null,
      idLocal: dto.idLocal ?? null,
      estado: EstadoAtencion.EN_CURSO,
    });
    this.aplicarCotizacion(atencion, cotizacion);
    const guardada = await this.atenciones.save(atencion);
    return this.obtener(guardada.id, usuario);
  }

  async actualizar(id: string, dto: ActualizarAtencionDto, usuario: UsuarioSesion) {
    const atencion = await this.obtenerEditable(id, usuario);
    if (dto.serviciosIds || dto.combosIds) {
      const cotizacion = await this.catalogo.cotizar(dto.serviciosIds ?? [], dto.combosIds ?? []);
      await this.fuenteDatos.transaction(async (gestor) => {
        await gestor.getRepository(DetalleAtencion).delete({ atencionId: atencion.id });
        this.aplicarCotizacion(atencion, cotizacion);
        await gestor.getRepository(Atencion).save(atencion);
      });
    }
    if (dto.detalles !== undefined || dto.clienteId) {
      await this.atenciones.update(atencion.id, {
        ...(dto.detalles !== undefined ? { detalles: dto.detalles } : {}),
        ...(dto.clienteId ? { clienteId: dto.clienteId, nombreClienteLibre: null } : {}),
      });
    }
    return this.obtener(id, usuario);
  }

  async finalizar(id: string, usuario: UsuarioSesion) {
    const atencion = await this.obtenerEditable(id, usuario);
    if (atencion.estado !== EstadoAtencion.EN_CURSO) {
      throw new BadRequestException('La atención ya fue finalizada');
    }
    await this.fuenteDatos.transaction(async (gestor) => {
      await gestor.getRepository(Atencion).update(atencion.id, { estado: EstadoAtencion.FINALIZADA, fin: new Date() });
      if (atencion.citaId) {
        await gestor.getRepository(Cita).update(atencion.citaId, { estado: EstadoCita.COMPLETADA });
      }
    });
    if (atencion.citaId) {
      this.eventos.emit(EVENTOS.CITA_ACTUALIZADA, { citaId: atencion.citaId, sucursalId: atencion.sucursalId });
    }
    return this.obtener(id, usuario);
  }

  async cobrar(id: string, dto: CobrarAtencionDto, usuario: UsuarioSesion) {
    const atencion = await this.obtenerEditable(id, usuario);
    const resumen = await this.fuenteDatos.transaction((gestor) => this.procesarCobro(gestor, atencion, dto, usuario));
    this.eventos.emit(EVENTOS.ATENCION_PAGADA, {
      atencionId: atencion.id,
      sucursalId: atencion.sucursalId,
      clienteId: atencion.clienteId,
    });
    if (atencion.citaId) {
      this.eventos.emit(EVENTOS.CITA_ACTUALIZADA, { citaId: atencion.citaId, sucursalId: atencion.sucursalId });
    }
    return { ...resumen, atencion: await this.obtener(id, usuario) };
  }

  async listar(filtro: FiltroAtencionesDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.consultaBase()
      .orderBy('atencion.inicio', filtro.orden)
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('atencion.sucursalId = :sucursalId', { sucursalId });
    }
    const barberoId = usuario.rol === Rol.BARBERO ? usuario.empleadoId : filtro.barberoId;
    if (barberoId) {
      consulta.andWhere('atencion.barberoId = :barberoId', { barberoId });
    }
    if (filtro.clienteId) {
      consulta.andWhere('atencion.clienteId = :clienteId', { clienteId: filtro.clienteId });
    }
    if (filtro.estado) {
      consulta.andWhere('atencion.estado = :estado', { estado: filtro.estado });
    }
    if (filtro.desde) {
      consulta.andWhere('atencion.inicio >= :desde', { desde: inicioDelDia(filtro.desde) });
    }
    if (filtro.hasta) {
      consulta.andWhere('atencion.inicio <= :hasta', { hasta: finDelDia(filtro.hasta) });
    }
    if (filtro.buscar) {
      consulta.andWhere(
        new Brackets((condicion) =>
          condicion
            .where('cliente.nombreCompleto ILIKE :buscar', { buscar: `%${filtro.buscar}%` })
            .orWhere('atencion.nombreClienteLibre ILIKE :buscar', { buscar: `%${filtro.buscar}%` }),
        ),
      );
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async obtener(id: string, usuario: UsuarioSesion) {
    const atencion = await this.consultaBase().where('atencion.id = :id', { id }).getOne();
    if (!atencion) {
      throw new NotFoundException('Atención no encontrada');
    }
    this.verificarAcceso(atencion, usuario);
    const adelanto = atencion.citaId ? await this.pagos.adelantoConfirmado(this.fuenteDatos.manager, atencion.citaId) : 0;
    return { ...atencion, adelantoPagado: adelanto, saldoPendiente: redondear(Math.max(0, atencion.total - adelanto)) };
  }

  async valorar(id: string, dto: ValorarAtencionDto, usuario: UsuarioSesion) {
    const atencion = await this.atenciones.findOne({ where: { id } });
    if (!atencion || !atencion.clienteId || atencion.clienteId !== usuario.clienteId) {
      throw new NotFoundException('Atención no encontrada');
    }
    if (atencion.estado === EstadoAtencion.EN_CURSO) {
      throw new BadRequestException('Solo puede valorar una atención finalizada');
    }
    const existente = await this.valoraciones.findOne({ where: { atencionId: id } });
    if (existente) {
      throw new ConflictException('Ya valoró esta atención');
    }
    return this.valoraciones.save(
      this.valoraciones.create({
        atencionId: id,
        clienteId: atencion.clienteId,
        puntuacion: dto.puntuacion,
        comentario: dto.comentario ?? null,
      }),
    );
  }

  async listarValoraciones(filtro: FiltroAtencionesDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.valoraciones
      .createQueryBuilder('valoracion')
      .innerJoinAndSelect('valoracion.atencion', 'atencion')
      .innerJoinAndSelect('atencion.barbero', 'barbero')
      .innerJoinAndSelect('valoracion.cliente', 'cliente')
      .orderBy('valoracion.creadoEn', 'DESC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('atencion.sucursalId = :sucursalId', { sucursalId });
    }
    const barberoId = usuario.rol === Rol.BARBERO ? usuario.empleadoId : filtro.barberoId;
    if (barberoId) {
      consulta.andWhere('atencion.barberoId = :barberoId', { barberoId });
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  private async procesarCobro(gestor: EntityManager, atencion: Atencion, dto: CobrarAtencionDto, usuario: UsuarioSesion) {
    const bloqueada = await gestor.getRepository(Atencion).findOne({
      where: { id: atencion.id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!bloqueada || bloqueada.estado === EstadoAtencion.PAGADA) {
      throw new BadRequestException('La atención ya fue cobrada');
    }
    const adelanto = atencion.citaId ? await this.pagos.adelantoConfirmado(gestor, atencion.citaId) : 0;
    let descuentoPuntos = 0;
    if (dto.puntosCanje) {
      if (!atencion.clienteId) {
        throw new BadRequestException('Solo clientes registrados pueden canjear puntos');
      }
      descuentoPuntos = await this.fidelidad.canjear(
        gestor,
        atencion.clienteId,
        dto.puntosCanje,
        'Canje de puntos en atención',
        atencion.id,
      );
      descuentoPuntos = Math.min(descuentoPuntos, Math.max(0, atencion.total - adelanto));
    }
    const descuentoTotal = redondear(atencion.descuento + descuentoPuntos);
    const totalFinal = redondear(atencion.subtotal - descuentoTotal);
    const montoACobrar = redondear(Math.max(0, totalFinal - adelanto));

    if (montoACobrar > 0) {
      await this.pagos.registrarPagoDirecto(gestor, {
        tipo: TipoPago.ATENCION,
        metodo: dto.metodo,
        monto: montoACobrar,
        sucursalId: atencion.sucursalId,
        concepto: `Atención ${atencion.detallesServicio.map((detalle) => detalle.nombre).join(', ')}`,
        usuarioId: usuario.id,
        atencionId: atencion.id,
        idLocal: dto.idLocal ?? null,
      });
    }

    const comision = await this.comisiones.registrarPorAtencion(gestor, {
      empleadoId: atencion.barberoId,
      sucursalId: atencion.sucursalId,
      atencionId: atencion.id,
      items: atencion.detallesServicio.map((detalle) => ({
        nombre: detalle.nombre,
        precioUnitario: detalle.precioUnitario,
        usaProductos: detalle.usaProductos,
        porcentajeComision: detalle.servicio?.porcentajeComision ?? null,
      })),
    });

    const puntosGanados = atencion.clienteId
      ? await this.fidelidad.acumular(gestor, atencion.clienteId, totalFinal, atencion.id)
      : 0;

    let venta = null;
    if (dto.productos?.length) {
      venta = await this.ventas.registrar(gestor, {
        sucursalId: atencion.sucursalId,
        clienteId: atencion.clienteId,
        vendedorId: atencion.barberoId,
        atencionId: atencion.id,
        productos: dto.productos,
        metodo: dto.metodo,
        usuarioId: usuario.id,
      });
    }

    await gestor.getRepository(Atencion).update(atencion.id, {
      estado: EstadoAtencion.PAGADA,
      fin: atencion.fin ?? new Date(),
      descuento: descuentoTotal,
      total: totalFinal,
    });
    if (atencion.citaId) {
      await gestor.getRepository(Cita).update(atencion.citaId, { estado: EstadoCita.COMPLETADA });
    }

    return {
      subtotal: atencion.subtotal,
      descuento: descuentoTotal,
      descuentoPuntos,
      total: totalFinal,
      adelanto,
      montoCobrado: montoACobrar,
      comisionBarbero: comision,
      puntosGanados,
      venta: venta ? { id: venta.id, total: venta.total } : null,
      totalConProductos: redondear(montoACobrar + (venta?.total ?? 0)),
    };
  }

  private aplicarCotizacion(atencion: Atencion, cotizacion: Cotizacion) {
    atencion.detallesServicio = cotizacion.items.map((item) =>
      this.fuenteDatos.getRepository(DetalleAtencion).create({
        servicioId: item.servicioId,
        comboId: item.comboId,
        nombre: item.nombre,
        precioUnitario: item.precioUnitario,
        descuento: item.descuento,
        usaProductos: item.usaProductos,
      }),
    );
    atencion.subtotal = cotizacion.subtotal;
    atencion.descuento = cotizacion.descuento;
    atencion.total = cotizacion.total;
  }

  private async resolverBarbero(barberoId: string | undefined, usuario: UsuarioSesion) {
    const repositorio = this.fuenteDatos.getRepository(Empleado);
    if (barberoId && usuario.rol !== Rol.BARBERO) {
      const barbero = await repositorio.findOne({ where: { id: barberoId } });
      if (!barbero) {
        throw new NotFoundException('Barbero no encontrado');
      }
      verificarAccesoSucursal(usuario, barbero.sucursalId);
      return barbero;
    }
    if (!usuario.empleadoId) {
      throw new BadRequestException('Debe indicar el barbero que realiza la atención');
    }
    const propio = await repositorio.findOne({ where: { id: usuario.empleadoId } });
    if (!propio) {
      throw new NotFoundException('Empleado no encontrado');
    }
    return propio;
  }

  private async obtenerEditable(id: string, usuario: UsuarioSesion) {
    const atencion = await this.consultaBase().where('atencion.id = :id', { id }).getOne();
    if (!atencion) {
      throw new NotFoundException('Atención no encontrada');
    }
    this.verificarAcceso(atencion, usuario);
    if (atencion.estado === EstadoAtencion.PAGADA) {
      throw new BadRequestException('La atención ya fue cobrada y no puede modificarse');
    }
    return atencion;
  }

  private verificarAcceso(atencion: Atencion, usuario: UsuarioSesion) {
    if (usuario.rol === Rol.CLIENTE) {
      if (atencion.clienteId !== usuario.clienteId) {
        throw new ForbiddenException('No puede acceder a esta atención');
      }
      return;
    }
    if (usuario.rol === Rol.BARBERO && atencion.barberoId !== usuario.empleadoId) {
      throw new ForbiddenException('Solo puede acceder a sus propias atenciones');
    }
    verificarAccesoSucursal(usuario, atencion.sucursalId);
  }

  private consultaBase() {
    return this.atenciones
      .createQueryBuilder('atencion')
      .innerJoinAndSelect('atencion.barbero', 'barbero')
      .innerJoinAndSelect('atencion.sucursal', 'sucursal')
      .leftJoinAndSelect('atencion.cliente', 'cliente')
      .leftJoinAndSelect('atencion.detallesServicio', 'detalle')
      .leftJoinAndSelect('detalle.servicio', 'servicio')
      .leftJoinAndSelect('atencion.valoracion', 'valoracion')
      .leftJoinAndSelect('atencion.cita', 'cita');
  }
}
