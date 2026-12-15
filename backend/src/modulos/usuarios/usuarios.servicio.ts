import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, ILike, Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Usuario } from './entidades/usuario.entidad';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { FiltroUsuariosDto } from './dto/filtro-usuarios.dto';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';

export interface DatosNuevoUsuario {
  correo: string;
  nombreUsuario: string;
  contrasena: string;
  nombreCompleto: string;
  rol: Rol;
  correoVerificado?: boolean;
  consentimientoDatosEn?: Date | null;
}

const RONDAS_HASH = 12;

@Injectable()
export class UsuariosServicio {
  constructor(
    @InjectRepository(Usuario)
    private readonly repositorio: Repository<Usuario>,
  ) {}

  async crear(datos: DatosNuevoUsuario, gestor?: EntityManager): Promise<Usuario> {
    const repositorio = gestor ? gestor.getRepository(Usuario) : this.repositorio;
    const correo = datos.correo.trim().toLowerCase();
    const nombreUsuario = datos.nombreUsuario.trim().toLowerCase();
    const existente = await repositorio.findOne({
      where: [{ correo }, { nombreUsuario }],
      withDeleted: true,
    });
    if (existente) {
      throw new ConflictException(
        existente.correo === correo ? 'El correo ya está registrado' : 'El nombre de usuario ya está en uso',
      );
    }
    const usuario = repositorio.create({
      correo,
      nombreUsuario,
      nombreCompleto: datos.nombreCompleto.trim(),
      rol: datos.rol,
      contrasenaHash: await this.cifrar(datos.contrasena),
      correoVerificado: datos.correoVerificado ?? false,
      consentimientoDatosEn: datos.consentimientoDatosEn ?? null,
    });
    return repositorio.save(usuario);
  }

  cifrar(contrasena: string) {
    return bcrypt.hash(contrasena, RONDAS_HASH);
  }

  compararContrasena(contrasena: string, hash: string) {
    return bcrypt.compare(contrasena, hash);
  }

  buscarConContrasena(identificador: string) {
    const valor = identificador.trim().toLowerCase();
    return this.repositorio
      .createQueryBuilder('usuario')
      .addSelect('usuario.contrasenaHash')
      .where('usuario.correo = :valor OR usuario.nombreUsuario = :valor', { valor })
      .getOne();
  }

  async buscarPorId(id: string): Promise<Usuario> {
    const usuario = await this.repositorio.findOne({ where: { id } });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return usuario;
  }

  buscarPorCorreo(correo: string) {
    return this.repositorio.findOne({ where: { correo: correo.trim().toLowerCase() } });
  }

  async construirSesion(usuarioId: string): Promise<UsuarioSesion> {
    const usuario = await this.repositorio.findOne({
      where: { id: usuarioId },
      relations: { empleado: true, cliente: true },
    });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return {
      id: usuario.id,
      correo: usuario.correo,
      nombreUsuario: usuario.nombreUsuario,
      nombreCompleto: usuario.nombreCompleto,
      rol: usuario.rol,
      sucursalId: usuario.empleado?.sucursalId ?? null,
      empleadoId: usuario.empleado?.id ?? null,
      clienteId: usuario.cliente?.id ?? null,
    };
  }

  async actualizarContrasena(usuarioId: string, nuevaContrasena: string) {
    await this.repositorio.update(usuarioId, { contrasenaHash: await this.cifrar(nuevaContrasena) });
  }

  async cambiarContrasena(usuarioId: string, actual: string, nueva: string) {
    const usuario = await this.repositorio
      .createQueryBuilder('usuario')
      .addSelect('usuario.contrasenaHash')
      .where('usuario.id = :usuarioId', { usuarioId })
      .getOne();
    if (!usuario || !(await this.compararContrasena(actual, usuario.contrasenaHash))) {
      throw new BadRequestException('La contraseña actual es incorrecta');
    }
    await this.actualizarContrasena(usuarioId, nueva);
    return { mensaje: 'Contraseña actualizada correctamente' };
  }

  async marcarCorreoVerificado(usuarioId: string) {
    await this.repositorio.update(usuarioId, { correoVerificado: true });
  }

  async registrarAcceso(usuarioId: string) {
    await this.repositorio.update(usuarioId, {
      ultimoAcceso: new Date(),
      intentosFallidos: 0,
      bloqueadoHasta: null,
    });
  }

  async registrarIntentoFallido(usuario: Usuario, maxIntentos: number, minutosBloqueo: number) {
    const bloqueoVencido = Boolean(usuario.bloqueadoHasta && usuario.bloqueadoHasta <= new Date());
    const intentos = (bloqueoVencido ? 0 : usuario.intentosFallidos) + 1;
    const bloqueadoHasta = intentos >= maxIntentos ? new Date(Date.now() + minutosBloqueo * 60_000) : null;
    await this.repositorio.update(usuario.id, { intentosFallidos: intentos, bloqueadoHasta });
    return { intentosFallidos: intentos, bloqueadoHasta };
  }

  async actualizarDatos(usuarioId: string, datos: Partial<Pick<Usuario, 'nombreCompleto' | 'correo' | 'activo' | 'rol'>>, gestor?: EntityManager) {
    const repositorio = gestor ? gestor.getRepository(Usuario) : this.repositorio;
    await repositorio.update(usuarioId, datos);
  }

  async listar(filtro: FiltroUsuariosDto) {
    const condicionBase = filtro.rol ? { rol: filtro.rol } : {};
    const condicion = filtro.buscar
      ? [
          { ...condicionBase, nombreCompleto: ILike(`%${filtro.buscar}%`) },
          { ...condicionBase, nombreUsuario: ILike(`%${filtro.buscar}%`) },
          { ...condicionBase, correo: ILike(`%${filtro.buscar}%`) },
        ]
      : condicionBase;
    const [datos, total] = await this.repositorio.findAndCount({
      where: condicion,
      order: { creadoEn: filtro.orden },
      skip: calcularSalto(filtro),
      take: filtro.limite,
    });
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async cambiarEstado(id: string, activo: boolean) {
    const usuario = await this.buscarPorId(id);
    usuario.activo = activo;
    if (activo) {
      usuario.intentosFallidos = 0;
      usuario.bloqueadoHasta = null;
    }
    return this.repositorio.save(usuario);
  }

  async anonimizar(usuarioId: string, gestor: EntityManager) {
    const marca = `eliminado-${usuarioId.slice(0, 8)}`;
    await gestor.getRepository(Usuario).update(usuarioId, {
      correo: `${marca}@anonimo.local`,
      nombreUsuario: marca,
      nombreCompleto: 'Usuario eliminado',
      activo: false,
    });
    await gestor.getRepository(Usuario).softDelete(usuarioId);
  }
}
