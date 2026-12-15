import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { createHash } from 'crypto';
import { UsuariosServicio } from '../usuarios/usuarios.servicio';
import { TokenUsuario } from '../usuarios/entidades/token-usuario.entidad';
import { Cliente } from '../clientes/entidades/cliente.entidad';
import { TipoToken } from '../../comun/enumeraciones/notificacion.enum';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { generarTokenSeguro } from '../../comun/utilidades/codigo';
import { EVENTOS, EventoTokenUsuario } from '../../comun/eventos/eventos-dominio';
import { IniciarSesionDto, RegistroDto } from './dto/autenticacion.dto';

export interface ResultadoSesion {
  tokenAcceso: string;
  tokenRefresco: string;
  usuario: UsuarioSesion;
}

const HORAS_VERIFICACION = 24;
const HORAS_RECUPERACION = 1;

@Injectable()
export class AutenticacionServicio {
  private readonly diasRefresco: number;
  private readonly requiereVerificacion: boolean;

  constructor(
    private readonly usuarios: UsuariosServicio,
    private readonly jwt: JwtService,
    private readonly eventos: EventEmitter2,
    private readonly fuenteDatos: DataSource,
    @InjectRepository(TokenUsuario)
    private readonly tokens: Repository<TokenUsuario>,
    configuracion: ConfigService,
  ) {
    this.diasRefresco = Number(configuracion.get<string>('JWT_DIAS_REFRESCO', '7'));
    this.requiereVerificacion = configuracion.get<string>('REQUERIR_VERIFICACION_CORREO', 'true') === 'true';
  }

  get duracionRefrescoMs() {
    return this.diasRefresco * 24 * 60 * 60 * 1000;
  }

  async registrar(dto: RegistroDto) {
    const usuario = await this.fuenteDatos.transaction(async (gestor) => {
      const nuevo = await this.usuarios.crear(
        {
          correo: dto.correo,
          nombreUsuario: dto.nombreUsuario,
          contrasena: dto.contrasena,
          nombreCompleto: dto.nombreCompleto,
          rol: Rol.CLIENTE,
          consentimientoDatosEn: new Date(),
        },
        gestor,
      );
      await gestor.getRepository(Cliente).save(
        gestor.getRepository(Cliente).create({
          usuarioId: nuevo.id,
          nombreCompleto: nuevo.nombreCompleto,
          telefono: dto.telefono ?? null,
        }),
      );
      return nuevo;
    });
    await this.emitirTokenCorreo(usuario.id, usuario.correo, usuario.nombreCompleto, TipoToken.VERIFICACION);
    return { mensaje: 'Registro exitoso. Revisa tu correo para verificar tu cuenta.' };
  }

  async reenviarVerificacion(correo: string) {
    const usuario = await this.usuarios.buscarPorCorreo(correo);
    if (usuario && !usuario.correoVerificado) {
      await this.emitirTokenCorreo(usuario.id, usuario.correo, usuario.nombreCompleto, TipoToken.VERIFICACION);
    }
    return { mensaje: 'Si el correo está registrado, recibirás un nuevo enlace de verificación.' };
  }

  async verificarCorreo(token: string) {
    const registro = await this.consumirToken(token, TipoToken.VERIFICACION);
    await this.usuarios.marcarCorreoVerificado(registro.usuarioId);
    return { mensaje: 'Correo verificado correctamente. Ya puedes iniciar sesión.' };
  }

  async iniciarSesion(dto: IniciarSesionDto): Promise<ResultadoSesion> {
    const usuario = await this.usuarios.buscarConContrasena(dto.identificador);
    if (!usuario || !(await this.usuarios.compararContrasena(dto.contrasena, usuario.contrasenaHash))) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }
    if (!usuario.activo) {
      throw new ForbiddenException('La cuenta está deshabilitada');
    }
    if (this.requiereVerificacion && usuario.rol === Rol.CLIENTE && !usuario.correoVerificado) {
      throw new ForbiddenException('Debe verificar su correo antes de iniciar sesión');
    }
    await this.usuarios.registrarAcceso(usuario.id);
    return this.emitirSesion(usuario.id);
  }

  async refrescar(tokenRefresco: string | undefined): Promise<ResultadoSesion> {
    if (!tokenRefresco) {
      throw new UnauthorizedException('Sesión expirada');
    }
    const registro = await this.tokens.findOne({
      where: { hash: this.hash(tokenRefresco), tipo: TipoToken.REFRESCO, usadoEn: IsNull(), expiraEn: MoreThan(new Date()) },
    });
    if (!registro) {
      throw new UnauthorizedException('Sesión expirada');
    }
    registro.usadoEn = new Date();
    await this.tokens.save(registro);
    const usuario = await this.usuarios.buscarPorId(registro.usuarioId);
    if (!usuario.activo) {
      throw new ForbiddenException('La cuenta está deshabilitada');
    }
    return this.emitirSesion(usuario.id);
  }

  async cerrarSesion(tokenRefresco: string | undefined) {
    if (tokenRefresco) {
      await this.tokens.update({ hash: this.hash(tokenRefresco), tipo: TipoToken.REFRESCO }, { usadoEn: new Date() });
    }
  }

  async solicitarRecuperacion(correo: string) {
    const usuario = await this.usuarios.buscarPorCorreo(correo);
    if (usuario?.activo) {
      await this.emitirTokenCorreo(usuario.id, usuario.correo, usuario.nombreCompleto, TipoToken.RECUPERACION);
    }
    return { mensaje: 'Si el correo está registrado, recibirás instrucciones para recuperar tu contraseña.' };
  }

  async restablecerContrasena(token: string, nuevaContrasena: string) {
    const registro = await this.consumirToken(token, TipoToken.RECUPERACION);
    await this.usuarios.actualizarContrasena(registro.usuarioId, nuevaContrasena);
    await this.tokens.update({ usuarioId: registro.usuarioId, tipo: TipoToken.REFRESCO, usadoEn: IsNull() }, { usadoEn: new Date() });
    return { mensaje: 'Contraseña restablecida correctamente' };
  }

  private async emitirSesion(usuarioId: string): Promise<ResultadoSesion> {
    const sesion = await this.usuarios.construirSesion(usuarioId);
    const tokenAcceso = await this.jwt.signAsync({ sub: sesion.id, ...sesion });
    const tokenRefresco = generarTokenSeguro();
    await this.tokens.save(
      this.tokens.create({
        usuarioId,
        tipo: TipoToken.REFRESCO,
        hash: this.hash(tokenRefresco),
        expiraEn: new Date(Date.now() + this.duracionRefrescoMs),
      }),
    );
    return { tokenAcceso, tokenRefresco, usuario: sesion };
  }

  private async emitirTokenCorreo(usuarioId: string, correo: string, nombreCompleto: string, tipo: TipoToken) {
    const token = generarTokenSeguro();
    const horas = tipo === TipoToken.VERIFICACION ? HORAS_VERIFICACION : HORAS_RECUPERACION;
    await this.tokens.update({ usuarioId, tipo, usadoEn: IsNull() }, { usadoEn: new Date() });
    await this.tokens.save(
      this.tokens.create({ usuarioId, tipo, hash: this.hash(token), expiraEn: new Date(Date.now() + horas * 3600000) }),
    );
    const evento: EventoTokenUsuario = { usuarioId, correo, nombreCompleto, token };
    this.eventos.emit(tipo === TipoToken.VERIFICACION ? EVENTOS.USUARIO_REGISTRADO : EVENTOS.RECUPERACION_SOLICITADA, evento);
  }

  private async consumirToken(token: string, tipo: TipoToken) {
    const registro = await this.tokens.findOne({
      where: { hash: this.hash(token), tipo, usadoEn: IsNull(), expiraEn: MoreThan(new Date()) },
    });
    if (!registro) {
      throw new BadRequestException('El enlace es inválido o ha expirado');
    }
    registro.usadoEn = new Date();
    await this.tokens.save(registro);
    return registro;
  }

  private hash(valor: string) {
    return createHash('sha256').update(valor).digest('hex');
  }
}
