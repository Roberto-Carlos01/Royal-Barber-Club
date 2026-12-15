import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { AusenciaEmpleado } from './entidades/ausencia-empleado.entidad';
import { EmpleadosServicio } from './empleados.servicio';
import { ActualizarAusenciaDto, CrearAusenciaDto, FiltroAusenciaDto } from './dto/asistencia-ausencia.dto';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { EstadoEmpleado, TipoAusencia } from '../../comun/enumeraciones/empleado.enum';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { resolverSucursal } from '../../comun/utilidades/alcance-sucursal';
import { ahoraLocal, ZONA_HORARIA } from '../../comun/utilidades/fechas';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';

const ESTADO_POR_AUSENCIA: Record<TipoAusencia, EstadoEmpleado> = {
  [TipoAusencia.PERMISO]: EstadoEmpleado.PERMISO,
  [TipoAusencia.DIA_LIBRE]: EstadoEmpleado.DIA_LIBRE,
  [TipoAusencia.VACACIONES]: EstadoEmpleado.VACACIONES,
};

@Injectable()
export class AusenciasServicio {
  constructor(
    @InjectRepository(AusenciaEmpleado)
    private readonly repositorio: Repository<AusenciaEmpleado>,
    private readonly empleados: EmpleadosServicio,
  ) {}

  async listar(filtro: FiltroAusenciaDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.repositorio
      .createQueryBuilder('ausencia')
      .innerJoinAndSelect('ausencia.empleado', 'empleado')
      .orderBy('ausencia.fechaInicio', 'DESC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (usuario.rol === Rol.BARBERO) {
      consulta.andWhere('ausencia.empleadoId = :propio', { propio: usuario.empleadoId });
    } else if (filtro.empleadoId) {
      consulta.andWhere('ausencia.empleadoId = :empleadoId', { empleadoId: filtro.empleadoId });
    }
    if (sucursalId) {
      consulta.andWhere('empleado.sucursalId = :sucursalId', { sucursalId });
    }
    if (filtro.tipo) {
      consulta.andWhere('ausencia.tipo = :tipo', { tipo: filtro.tipo });
    }
    if (filtro.desde) {
      consulta.andWhere('ausencia.fechaFin >= :desde', { desde: filtro.desde });
    }
    if (filtro.hasta) {
      consulta.andWhere('ausencia.fechaInicio <= :hasta', { hasta: filtro.hasta });
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async crear(dto: CrearAusenciaDto, usuario: UsuarioSesion) {
    await this.empleados.obtener(dto.empleadoId, usuario);
    this.validarRango(dto.fechaInicio, dto.fechaFin);
    await this.validarSolapamiento(dto.empleadoId, dto.fechaInicio, dto.fechaFin);
    const ausencia = await this.repositorio.save(
      this.repositorio.create({ ...dto, motivo: dto.motivo ?? null, aprobadoPorId: usuario.id }),
    );
    await this.sincronizarEstados();
    return ausencia;
  }

  async actualizar(id: string, dto: ActualizarAusenciaDto, usuario: UsuarioSesion) {
    const ausencia = await this.obtener(id, usuario);
    Object.assign(ausencia, dto);
    this.validarRango(ausencia.fechaInicio, ausencia.fechaFin);
    await this.validarSolapamiento(ausencia.empleadoId, ausencia.fechaInicio, ausencia.fechaFin, id);
    const guardada = await this.repositorio.save(ausencia);
    await this.sincronizarEstados();
    return guardada;
  }

  async eliminar(id: string, usuario: UsuarioSesion) {
    await this.obtener(id, usuario);
    await this.repositorio.softDelete(id);
    await this.sincronizarEstados();
    return { mensaje: 'Ausencia eliminada' };
  }

  async estaAusente(empleadoId: string, fecha: string) {
    const cantidad = await this.repositorio.count({
      where: { empleadoId, fechaInicio: LessThanOrEqual(fecha), fechaFin: MoreThanOrEqual(fecha) },
    });
    return cantidad > 0;
  }

  @Cron('5 0 * * *', { timeZone: ZONA_HORARIA })
  async sincronizarEstados() {
    const hoy = ahoraLocal().format('YYYY-MM-DD');
    const vigentes = await this.repositorio.find({
      where: { fechaInicio: LessThanOrEqual(hoy), fechaFin: MoreThanOrEqual(hoy) },
    });
    const estados = new Map<string, EstadoEmpleado>();
    for (const ausencia of vigentes) {
      estados.set(ausencia.empleadoId, ESTADO_POR_AUSENCIA[ausencia.tipo]);
    }
    await this.empleados.actualizarEstadosMasivo(estados);
  }

  private async obtener(id: string, usuario: UsuarioSesion) {
    const ausencia = await this.repositorio.findOne({ where: { id } });
    if (!ausencia) {
      throw new NotFoundException('Ausencia no encontrada');
    }
    if (usuario.rol === Rol.BARBERO) {
      throw new ForbiddenException('No puede modificar ausencias');
    }
    await this.empleados.obtener(ausencia.empleadoId, usuario);
    return ausencia;
  }

  private validarRango(inicio: string, fin: string) {
    if (inicio > fin) {
      throw new BadRequestException('La fecha de inicio debe ser anterior o igual a la fecha de fin');
    }
  }

  private async validarSolapamiento(empleadoId: string, inicio: string, fin: string, excluirId?: string) {
    const consulta = this.repositorio
      .createQueryBuilder('ausencia')
      .where('ausencia.empleadoId = :empleadoId', { empleadoId })
      .andWhere('ausencia.fechaInicio <= :fin AND ausencia.fechaFin >= :inicio', { inicio, fin });
    if (excluirId) {
      consulta.andWhere('ausencia.id <> :excluirId', { excluirId });
    }
    if ((await consulta.getCount()) > 0) {
      throw new BadRequestException('El empleado ya tiene una ausencia registrada en ese periodo');
    }
  }
}
