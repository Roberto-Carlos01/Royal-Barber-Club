import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';
import { Empleado } from './entidades/empleado.entidad';
import { TurnoEmpleado } from './entidades/turno-empleado.entidad';
import {
  ActualizarEmpleadoDto,
  ActualizarTurnosDto,
  CrearEmpleadoDto,
  FiltroEmpleadosDto,
} from './dto/empleado.dto';
import { UsuariosServicio } from '../usuarios/usuarios.servicio';
import { ArchivosServicio } from '../archivos/archivos.servicio';
import { SucursalesServicio } from '../sucursales/sucursales.servicio';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { CargoEmpleado, EstadoEmpleado } from '../../comun/enumeraciones/empleado.enum';
import { resolverSucursal, verificarAccesoSucursal } from '../../comun/utilidades/alcance-sucursal';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';
import { horaAMinutos } from '../../comun/utilidades/fechas';

@Injectable()
export class EmpleadosServicio {
  constructor(
    @InjectRepository(Empleado)
    private readonly repositorio: Repository<Empleado>,
    private readonly usuarios: UsuariosServicio,
    private readonly archivos: ArchivosServicio,
    private readonly sucursales: SucursalesServicio,
    private readonly fuenteDatos: DataSource,
  ) {}

  async listar(filtro: FiltroEmpleadosDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.repositorio
      .createQueryBuilder('empleado')
      .leftJoinAndSelect('empleado.sucursal', 'sucursal')
      .leftJoinAndSelect('empleado.usuario', 'usuario')
      .orderBy('empleado.nombreCompleto', 'ASC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('empleado.sucursalId = :sucursalId', { sucursalId });
    }
    if (filtro.cargo) {
      consulta.andWhere('empleado.cargo = :cargo', { cargo: filtro.cargo });
    }
    if (filtro.estado) {
      consulta.andWhere('empleado.estado = :estado', { estado: filtro.estado });
    }
    if (filtro.buscar) {
      consulta.andWhere(
        new Brackets((condicion) =>
          condicion
            .where('empleado.nombreCompleto ILIKE :buscar', { buscar: `%${filtro.buscar}%` })
            .orWhere('empleado.ci ILIKE :buscar', { buscar: `%${filtro.buscar}%` }),
        ),
      );
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  listarBarberosActivos(sucursalId: string) {
    return this.repositorio.find({
      where: { sucursalId, estado: EstadoEmpleado.ACTIVO, usuario: { activo: true } },
      relations: { turnos: true, usuario: true },
      order: { nombreCompleto: 'ASC' },
    });
  }

  listarBarberosPublicos(sucursalId?: string) {
    return this.repositorio.find({
      where: { ...(sucursalId ? { sucursalId } : {}), usuario: { activo: true } },
      relations: { usuario: true },
      select: { id: true, nombreCompleto: true, fotoUrl: true, sucursalId: true, cargo: true, estado: true, usuario: { id: true } },
      order: { nombreCompleto: 'ASC' },
    });
  }

  async obtener(id: string, usuario?: UsuarioSesion) {
    const empleado = await this.repositorio.findOne({
      where: { id },
      relations: { sucursal: true, turnos: true, usuario: true },
      order: { turnos: { diaSemana: 'ASC' } },
    });
    if (!empleado) {
      throw new NotFoundException('Empleado no encontrado');
    }
    if (usuario) {
      this.verificarAcceso(usuario, empleado);
    }
    return empleado;
  }

  async crear(dto: CrearEmpleadoDto, usuario: UsuarioSesion) {
    verificarAccesoSucursal(usuario, dto.sucursalId);
    if (usuario.rol === Rol.ENCARGADO && dto.cargo === CargoEmpleado.ENCARGADO) {
      throw new ForbiddenException('Solo el administrador puede registrar encargados');
    }
    await this.sucursales.obtener(dto.sucursalId);
    const id = await this.fuenteDatos.transaction(async (gestor) => {
      const nuevoUsuario = await this.usuarios.crear(
        {
          correo: dto.correo,
          nombreUsuario: dto.nombreUsuario,
          contrasena: dto.contrasena,
          nombreCompleto: dto.nombreCompleto,
          rol: dto.cargo === CargoEmpleado.ENCARGADO ? Rol.ENCARGADO : Rol.BARBERO,
          correoVerificado: true,
        },
        gestor,
      );
      const repositorio = gestor.getRepository(Empleado);
      const empleado = await repositorio.save(
        repositorio.create({
          usuarioId: nuevoUsuario.id,
          nombreCompleto: dto.nombreCompleto,
          ci: dto.ci,
          telefono: dto.telefono,
          direccion: dto.direccion ?? null,
          fechaNacimiento: dto.fechaNacimiento ?? null,
          sucursalId: dto.sucursalId,
          cargo: dto.cargo,
          tipoHorario: dto.tipoHorario,
        }),
      );
      return empleado.id;
    });
    return this.obtener(id);
  }

  async actualizar(id: string, dto: ActualizarEmpleadoDto, usuario: UsuarioSesion) {
    const empleado = await this.obtener(id, usuario);
    if (dto.sucursalId) {
      verificarAccesoSucursal(usuario, dto.sucursalId);
    }
    if (usuario.rol === Rol.ENCARGADO && dto.cargo === CargoEmpleado.ENCARGADO) {
      throw new ForbiddenException('Solo el administrador puede asignar el cargo de encargado');
    }
    await this.fuenteDatos.transaction(async (gestor) => {
      const { correo, ...datosEmpleado } = dto;
      Object.assign(empleado, datosEmpleado);
      await gestor.getRepository(Empleado).save(empleado);
      if (empleado.usuarioId) {
        await this.usuarios.actualizarDatos(
          empleado.usuarioId,
          {
            nombreCompleto: empleado.nombreCompleto,
            ...(correo ? { correo: correo.toLowerCase() } : {}),
            ...(dto.cargo ? { rol: dto.cargo === CargoEmpleado.ENCARGADO ? Rol.ENCARGADO : Rol.BARBERO } : {}),
          },
          gestor,
        );
      }
    });
    return this.obtener(id);
  }

  async eliminar(id: string, usuario: UsuarioSesion) {
    const empleado = await this.obtener(id, usuario);
    await this.fuenteDatos.transaction(async (gestor) => {
      if (empleado.usuarioId) {
        await this.usuarios.actualizarDatos(empleado.usuarioId, { activo: false }, gestor);
      }
      await gestor.getRepository(Empleado).softDelete(id);
    });
    return { mensaje: 'Empleado eliminado' };
  }

  async actualizarFoto(id: string, archivo: Express.Multer.File | undefined, usuario: UsuarioSesion) {
    const empleado = await this.obtener(id, usuario);
    const url = await this.archivos.guardarImagen(archivo, 'empleados');
    await this.archivos.eliminar(empleado.fotoUrl);
    empleado.fotoUrl = url;
    return this.repositorio.save(empleado);
  }

  async cambiarEstado(id: string, estado: EstadoEmpleado, usuario: UsuarioSesion) {
    const empleado = await this.obtener(id, usuario);
    empleado.estado = estado;
    return this.repositorio.save(empleado);
  }

  async actualizarTurnos(id: string, dto: ActualizarTurnosDto, usuario: UsuarioSesion) {
    await this.obtener(id, usuario);
    for (const turno of dto.turnos) {
      if (horaAMinutos(turno.horaInicio) >= horaAMinutos(turno.horaFin)) {
        throw new BadRequestException('La hora de inicio del turno debe ser anterior a la hora de fin');
      }
    }
    await this.fuenteDatos.transaction(async (gestor) => {
      const repositorio = gestor.getRepository(TurnoEmpleado);
      await repositorio.delete({ empleadoId: id });
      await repositorio.save(dto.turnos.map((turno) => repositorio.create({ ...turno, empleadoId: id })));
    });
    return this.obtener(id);
  }

  async actualizarEstadosMasivo(estados: Map<string, EstadoEmpleado>) {
    const empleados = await this.repositorio.find();
    for (const empleado of empleados) {
      const nuevoEstado = estados.get(empleado.id) ?? EstadoEmpleado.ACTIVO;
      if (empleado.estado !== nuevoEstado) {
        await this.repositorio.update(empleado.id, { estado: nuevoEstado });
      }
    }
  }

  private verificarAcceso(usuario: UsuarioSesion, empleado: Empleado) {
    if (usuario.rol === Rol.BARBERO && usuario.empleadoId !== empleado.id) {
      throw new ForbiddenException('Solo puede consultar su propia información');
    }
    verificarAccesoSucursal(usuario, empleado.sucursalId);
  }
}
