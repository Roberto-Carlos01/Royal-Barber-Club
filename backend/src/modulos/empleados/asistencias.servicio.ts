import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Asistencia } from './entidades/asistencia.entidad';
import { EmpleadosServicio } from './empleados.servicio';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { FiltroAsistenciaDto } from './dto/asistencia-ausencia.dto';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { resolverSucursal } from '../../comun/utilidades/alcance-sucursal';
import { ahoraLocal } from '../../comun/utilidades/fechas';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';

@Injectable()
export class AsistenciasServicio {
  constructor(
    @InjectRepository(Asistencia)
    private readonly repositorio: Repository<Asistencia>,
    private readonly empleados: EmpleadosServicio,
  ) {}

  async registrarIngreso(empleadoId: string, usuario: UsuarioSesion) {
    await this.empleados.obtener(empleadoId, usuario);
    const fecha = ahoraLocal().format('YYYY-MM-DD');
    const existente = await this.repositorio.findOne({ where: { empleadoId, fecha } });
    if (existente) {
      throw new BadRequestException('El ingreso de hoy ya fue registrado');
    }
    return this.repositorio.save(this.repositorio.create({ empleadoId, fecha, horaIngreso: new Date() }));
  }

  async registrarSalida(empleadoId: string, usuario: UsuarioSesion) {
    await this.empleados.obtener(empleadoId, usuario);
    const fecha = ahoraLocal().format('YYYY-MM-DD');
    const asistencia = await this.repositorio.findOne({ where: { empleadoId, fecha } });
    if (!asistencia) {
      throw new BadRequestException('Primero debe registrar el ingreso');
    }
    if (asistencia.horaSalida) {
      throw new BadRequestException('La salida de hoy ya fue registrada');
    }
    asistencia.horaSalida = new Date();
    return this.repositorio.save(asistencia);
  }

  async hoy(empleadoId: string) {
    const fecha = ahoraLocal().format('YYYY-MM-DD');
    return this.repositorio.findOne({ where: { empleadoId, fecha } });
  }

  async listar(filtro: FiltroAsistenciaDto, usuario: UsuarioSesion) {
    let empleadoId = filtro.empleadoId;
    if (usuario.rol === Rol.BARBERO) {
      if (empleadoId && empleadoId !== usuario.empleadoId) {
        throw new ForbiddenException('Solo puede consultar su propia asistencia');
      }
      empleadoId = usuario.empleadoId ?? undefined;
    }
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.repositorio
      .createQueryBuilder('asistencia')
      .innerJoinAndSelect('asistencia.empleado', 'empleado')
      .orderBy('asistencia.fecha', 'DESC')
      .addOrderBy('empleado.nombreCompleto', 'ASC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (empleadoId) {
      consulta.andWhere('asistencia.empleadoId = :empleadoId', { empleadoId });
    }
    if (sucursalId) {
      consulta.andWhere('empleado.sucursalId = :sucursalId', { sucursalId });
    }
    if (filtro.desde) {
      consulta.andWhere('asistencia.fecha >= :desde', { desde: filtro.desde });
    }
    if (filtro.hasta) {
      consulta.andWhere('asistencia.fecha <= :hasta', { hasta: filtro.hasta });
    }
    const [datos, total] = await consulta.getManyAndCount();
    const conHoras = datos.map((asistencia) => ({
      ...asistencia,
      horasTrabajadas: asistencia.horaSalida
        ? Math.round(((asistencia.horaSalida.getTime() - asistencia.horaIngreso.getTime()) / 3600000) * 100) / 100
        : null,
    }));
    return paginar(conHoras, total, filtro.pagina, filtro.limite);
  }
}
