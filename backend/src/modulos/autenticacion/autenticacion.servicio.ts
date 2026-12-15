import { BadRequestException, ForbiddenException, HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { createHash } from 'crypto';
import { UsuariosServicio } from '../usuarios/usuarios.servicio';
import { TokenUsuario } from '../usuarios/entidades/token-usuario.entidad';
import { Cliente } from '../clientes/entidades/cliente.entidad';
import { AuditoriaServicio } from '../auditoria/auditoria.servicio';
import { CaptchaServicio } from './captcha.servicio';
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

export interface ContextoAcceso {
  ip: string | null;
  navegador: string | null;
}

const HORAS_VERIFICACION = 24;
const HORAS_RECUPERACION = 1;

@Injectable()
export class AutenticacionServicio {
  private readonly diasRefresco: number;
  private readonly requiereVerificacion: boolean;
  private readonly maxIntentos: number;
  private readonly minutosBloqueo: number;

  constructor(
    private readonly usuarios: UsuariosServicio,
    private readonly jwt: JwtService,
    private readonly eventos: EventEmitter2,
    private readonly fuenteDatos: DataSource,
    private readonly auditoria: AuditoriaServicio,
    private readonly captcha: CaptchaServicio,
    @InjectRepository(TokenUsuario)
    private readonly tokens: Repository<TokenUsuario>,
    configuracion: ConfigService,
  ) {
    this.diasRefresco = Number(configuracion.get<string>('JWT_DIAS_REFRESCO', '7'));
    this.requiereVerificacion = configuracion.get<string>('REQUERIR_VERIFICACION_CORREO', 'true') === 'true';
    this.maxIntentos = Number(configuracion.get<string>('MAX_INTENTOS_LOGIN', '3')) || 3;
    this.minutosBloqueo = Number(configuracion.get<string>('MINUTOS_BLOQUEO_LOGIN', '5')) || 5;
  }

  get duracionRefrescoMs() {
    return this.diasRefresco * 24 * 60 * 60 * 1000;
  }

  async registrar(dto: RegistroDto) {
    this.captcha.validar(dto.captchaId, dto.captchaRespuesta);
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

  async iniciarSesion(dto: IniciarSesionDto, contexto?: ContextoAcceso): Promise<ResultadoSesion> {
    this.captcha.validar(dto.captchaId, dto.captchaRespuesta);
    const usuario = await this.usuarios.buscarConContrasena(dto.identificador);
    if (usuario?.bloqueadoHasta && usuario.bloqueadoHasta > new Date()) {
      const segundosRestantes = Math.max(1, Math.ceil((usuario.bloqueadoHasta.getTime() - Date.now()) / 1000));
      const minutos = Math.ceil(segundosRestantes / 60);
      await this.registrarAccesoAuditoria('INGRESO_FALLIDO', usuario.id, usuario.nombreUsuario, '/api/v1/autenticacion/iniciar-sesion', 423, contexto);
      throw new HttpException(
        {
          message: `Cuenta bloqueada temporalmente tras ${this.maxIntentos} intentos fallidos. Reintenta en ${minutos} min.`,
          detalles: { bloqueadoHasta: usuario.bloqueadoHasta.toISOString(), segundosRestantes },
        },
        423,
      );
    }
    if (!usuario || !(await this.usuarios.compararContrasena(dto.contrasena, usuario.contrasenaHash))) {
      if (usuario) {
        const { intentosFallidos, bloqueadoHasta } = await this.usuarios.registrarIntentoFallido(usuario, this.maxIntentos, this.minutosBloqueo);
        const codigo = bloqueadoHasta ? 423 : 401;
        await this.registrarAccesoAuditoria('INGRESO_FALLIDO', usuario.id, usuario.nombreUsuario, '/api/v1/autenticacion/iniciar-sesion', codigo, contexto);
        if (bloqueadoHasta) {
          throw new HttpException(
            {
              message: `Has superado los ${this.maxIntentos} intentos fallidos. Acceso bloqueado por ${this.minutosBloqueo} minutos.`,
              detalles: { bloqueadoHasta: bloqueadoHasta.toISOString(), segundosRestantes: this.minutosBloqueo * 60 },
            },
            423,
          );
        }
        const restantes = Math.max(1, this.maxIntentos - intentosFallidos);
        throw new UnauthorizedException({
          message: `Credenciales incorrectas. Te ${restantes === 1 ? 'queda' : 'quedan'} ${restantes} ${restantes === 1 ? 'intento' : 'intentos'} antes del bloqueo temporal.`,
          detalles: { intentosRestantes: restantes },
        });
      }
      await this.registrarAccesoAuditoria('INGRESO_FALLIDO', null, dto.identificador.slice(0, 150), '/api/v1/autenticacion/iniciar-sesion', 401, contexto);
      throw new UnauthorizedException('Credenciales incorrectas');
    }
    if (!usuario.activo) {
      await this.registrarAccesoAuditoria('INGRESO_FALLIDO', usuario.id, usuario.nombreUsuario, '/api/v1/autenticacion/iniciar-sesion', 403, contexto);
      throw new ForbiddenException('La cuenta está deshabilitada');
    }
    if (this.requiereVerificacion && usuario.rol === Rol.CLIENTE && !usuario.correoVerificado) {
      throw new ForbiddenException('Debe verificar su correo antes de iniciar sesión');
    }
    await this.usuarios.registrarAcceso(usuario.id);
    const sesion = await this.emitirSesion(usuario.id);
    await this.registrarAccesoAuditoria('INGRESO', usuario.id, usuario.nombreUsuario, '/api/v1/autenticacion/iniciar-sesion', 200, contexto);
    return sesion;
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

  async cerrarSesion(tokenRefresco: string | undefined, contexto?: ContextoAcceso) {
    if (tokenRefresco) {
      const hashToken = this.hash(tokenRefresco);
      const registro = await this.tokens.findOne({ where: { hash: hashToken, tipo: TipoToken.REFRESCO } });
      await this.tokens.update({ hash: hashToken, tipo: TipoToken.REFRESCO }, { usadoEn: new Date() });
      const usuario = registro ? await this.usuarios.buscarPorId(registro.usuarioId).catch(() => null) : null;
      await this.registrarAccesoAuditoria(
        'SALIDA',
        usuario?.id ?? null,
        usuario?.nombreUsuario ?? null,
        '/api/v1/autenticacion/cerrar-sesion',
        204,
        contexto,
      );
      return;
    }
    await this.registrarAccesoAuditoria('SALIDA', null, null, '/api/v1/autenticacion/cerrar-sesion', 204, contexto);
  }

  private registrarAccesoAuditoria(
    tipoEvento: 'INGRESO' | 'SALIDA' | 'INGRESO_FALLIDO',
    usuarioId: string | null,
    usuarioNombre: string | null,
    ruta: string,
    codigoEstado: number,
    contexto?: ContextoAcceso,
  ) {
    return this.auditoria.registrar({
      usuarioId,
      usuarioNombre,
      tipoEvento,
      accion: 'POST',
      entidad: 'Autenticacion',
      ruta,
      datos: { evento: tipoEvento },
      ip: contexto?.ip ?? null,
      navegador: contexto?.navegador ?? null,
      codigoEstado,
    });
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
