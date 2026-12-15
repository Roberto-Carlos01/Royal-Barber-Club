import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Capacitacion } from './entidades/capacitacion.entidad';
import { Empleado } from '../empleados/entidades/empleado.entidad';
import { ActualizarCapacitacionDto, CrearCapacitacionDto, FiltroCapacitacionDto } from './dto/capacitacion.dto';
import { AgendaServicio } from '../agenda/agenda.servicio';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { resolverSucursal, verificarAccesoSucursal } from '../../comun/utilidades/alcance-sucursal';
import { horaAMinutos } from '../../comun/utilidades/fechas';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';

@Injectable()
export class CapacitacionesServicio {
  constructor(
    @InjectRepository(Capacitacion)
    private readonly repositorio: Repository<Capacitacion>,
    private readonly agenda: AgendaServicio,
    private readonly fuenteDatos: DataSource,
  ) {}

  async listar(filtro: FiltroCapacitacionDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.repositorio
      .createQueryBuilder('capacitacion')
      .leftJoinAndSelect('capacitacion.asistentes', 'asistente')
      .leftJoinAndSelect('capacitacion.sucursal', 'sucursal')
      .leftJoinAndSelect('capacitacion.marca', 'marca')
      .orderBy('capacitacion.fecha', filtro.orden)
      .addOrderBy('capacitacion.horaInicio', 'ASC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('capacitacion.sucursalId = :sucursalId', { sucursalId });
    }
    if (usuario.rol === Rol.BARBERO) {
      consulta.andWhere(
        'capacitacion.id IN (SELECT ca.capacitaciones_id FROM capacitaciones_asistentes ca WHERE ca.empleados_id = :propio)',
        { propio: usuario.empleadoId },
      );
    }
    if (filtro.tipo) {
      consulta.andWhere('capacitacion.tipo = :tipo', { tipo: filtro.tipo });
    }
    if (filtro.desde) {
      consulta.andWhere('capacitacion.fecha >= :desde', { desde: filtro.desde });
    }
    if (filtro.hasta) {
      consulta.andWhere('capacitacion.fecha <= :hasta', { hasta: filtro.hasta });
    }
    if (filtro.buscar) {
      consulta.andWhere('capacitacion.tematica ILIKE :buscar', { buscar: `%${filtro.buscar}%` });
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async obtener(id: string) {
    const capacitacion = await this.repositorio.findOne({
      where: { id },
      relations: { asistentes: true, sucursal: true, marca: true },
    });
    if (!capacitacion) {
      throw new NotFoundException('Capacitación no encontrada');
    }
    return capacitacion;
  }

  async crear(dto: CrearCapacitacionDto, usuario: UsuarioSesion) {
    verificarAccesoSucursal(usuario, dto.sucursalId);
    this.validarHoras(dto.horaInicio, dto.horaFin);
    const id = await this.fuenteDatos.transaction(async (gestor) => {
      const asistentes = await this.cargarAsistentes(gestor.getRepository(Empleado), dto.asistentesIds);
      const { asistentesIds, ...datos } = dto;
      const capacitacion = await gestor
        .getRepository(Capacitacion)
        .save(gestor.getRepository(Capacitacion).create({ ...datos, marcaId: dto.marcaId ?? null, asistentes }));
      await this.agenda.sincronizarBloqueosCapacitacion(gestor, capacitacion);
      return capacitacion.id;
    });
    this.agenda.notificarCambioBloqueos(dto.sucursalId);
    return this.obtener(id);
  }

  async actualizar(id: string, dto: ActualizarCapacitacionDto, usuario: UsuarioSesion) {
    const capacitacion = await this.obtener(id);
    verificarAccesoSucursal(usuario, capacitacion.sucursalId);
    if (dto.sucursalId) {
      verificarAccesoSucursal(usuario, dto.sucursalId);
    }
    await this.fuenteDatos.transaction(async (gestor) => {
      const { asistentesIds, ...datos } = dto;
      Object.assign(capacitacion, datos);
      this.validarHoras(capacitacion.horaInicio, capacitacion.horaFin);
      if (asistentesIds) {
        capacitacion.asistentes = await this.cargarAsistentes(gestor.getRepository(Empleado), asistentesIds);
      }
      await gestor.getRepository(Capacitacion).save(capacitacion);
      await this.agenda.sincronizarBloqueosCapacitacion(gestor, capacitacion);
    });
    this.agenda.notificarCambioBloqueos(capacitacion.sucursalId);
    return this.obtener(id);
  }

  async eliminar(id: string, usuario: UsuarioSesion) {
    const capacitacion = await this.obtener(id);
    verificarAccesoSucursal(usuario, capacitacion.sucursalId);
    await this.fuenteDatos.transaction(async (gestor) => {
      capacitacion.bloquearAgenda = false;
      await this.agenda.sincronizarBloqueosCapacitacion(gestor, capacitacion);
      await gestor.getRepository(Capacitacion).softDelete(id);
    });
    this.agenda.notificarCambioBloqueos(capacitacion.sucursalId);
    return { mensaje: 'Capacitación eliminada' };
  }

  private async cargarAsistentes(repositorio: Repository<Empleado>, ids: string[]) {
    if (ids.length === 0) {
      return [];
    }
    const asistentes = await repositorio.find({ where: { id: In(ids) } });
    if (asistentes.length !== ids.length) {
      throw new BadRequestException('Algunos asistentes no existen');
    }
    return asistentes;
  }

  private validarHoras(inicio: string, fin: string) {
    if (horaAMinutos(inicio) >= horaAMinutos(fin)) {
      throw new BadRequestException('La hora de inicio debe ser anterior a la hora de fin');
    }
  }
}
