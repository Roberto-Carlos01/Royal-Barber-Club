import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { Publico } from '../../comun/decoradores/publico.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { AutenticacionServicio, ContextoAcceso, ResultadoSesion } from './autenticacion.servicio';
import { CaptchaServicio } from './captcha.servicio';
import { UsuariosServicio } from '../usuarios/usuarios.servicio';
import {
  CambiarContrasenaDto,
  IniciarSesionDto,
  OlvideContrasenaDto,
  ReenviarVerificacionDto,
  RegistroDto,
  RestablecerContrasenaDto,
  TokenDto,
} from './dto/autenticacion.dto';

const COOKIE_REFRESCO = 'token_refresco';

@ApiTags('Autenticación')
@Controller('autenticacion')
export class AutenticacionControlador {
  private readonly cookieSegura: boolean;
  private readonly cookieSameSite: 'lax' | 'none';

  constructor(
    private readonly servicio: AutenticacionServicio,
    private readonly usuarios: UsuariosServicio,
    private readonly captcha: CaptchaServicio,
    configuracion: ConfigService,
  ) {
    const esProduccion = configuracion.get<string>('ENTORNO') === 'produccion';
    const urlFrontend = configuracion.get<string>('URL_FRONTEND', '');
    const esHttps = urlFrontend.toLowerCase().includes('https://');
    this.cookieSegura = esProduccion && esHttps;
    this.cookieSameSite = this.cookieSegura ? 'none' : 'lax';
  }

  @Publico()
  @Get('captcha')
  generarCaptcha() {
    return this.captcha.generar();
  }

  @Publico()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('registro')
  registrar(@Body() dto: RegistroDto) {
    return this.servicio.registrar(dto);
  }

  @Publico()
  @HttpCode(HttpStatus.OK)
  @Post('verificar-correo')
  verificarCorreo(@Body() dto: TokenDto) {
    return this.servicio.verificarCorreo(dto.token);
  }

  @Publico()
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('reenviar-verificacion')
  reenviarVerificacion(@Body() dto: ReenviarVerificacionDto) {
    return this.servicio.reenviarVerificacion(dto.correo);
  }

  @Publico()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('iniciar-sesion')
  async iniciarSesion(@Body() dto: IniciarSesionDto, @Req() peticion: Request, @Res({ passthrough: true }) respuesta: Response) {
    return this.responderSesion(await this.servicio.iniciarSesion(dto, this.contexto(peticion)), respuesta);
  }

  @Publico()
  @HttpCode(HttpStatus.OK)
  @Post('refrescar')
  async refrescar(@Req() peticion: Request, @Res({ passthrough: true }) respuesta: Response) {
    return this.responderSesion(await this.servicio.refrescar(peticion.cookies?.[COOKIE_REFRESCO]), respuesta);
  }

  @Publico()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('cerrar-sesion')
  async cerrarSesion(@Req() peticion: Request, @Res({ passthrough: true }) respuesta: Response) {
    await this.servicio.cerrarSesion(peticion.cookies?.[COOKIE_REFRESCO], this.contexto(peticion));
    respuesta.clearCookie(COOKIE_REFRESCO, {
      path: '/api/v1/autenticacion',
      httpOnly: true,
      secure: this.cookieSegura,
      sameSite: this.cookieSameSite,
    });
  }

  @Publico()
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('olvide-contrasena')
  olvideContrasena(@Body() dto: OlvideContrasenaDto) {
    return this.servicio.solicitarRecuperacion(dto.correo);
  }

  @Publico()
  @HttpCode(HttpStatus.OK)
  @Post('restablecer-contrasena')
  restablecer(@Body() dto: RestablecerContrasenaDto) {
    return this.servicio.restablecerContrasena(dto.token, dto.nuevaContrasena);
  }

  @ApiBearerAuth()
  @Get('perfil')
  perfil(@UsuarioActual() usuario: UsuarioSesion) {
    return this.usuarios.construirSesion(usuario.id);
  }

  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @Post('cambiar-contrasena')
  cambiarContrasena(@UsuarioActual() usuario: UsuarioSesion, @Body() dto: CambiarContrasenaDto) {
    return this.usuarios.cambiarContrasena(usuario.id, dto.contrasenaActual, dto.nuevaContrasena);
  }

  private responderSesion(resultado: ResultadoSesion, respuesta: Response) {
    respuesta.cookie(COOKIE_REFRESCO, resultado.tokenRefresco, {
      httpOnly: true,
      secure: this.cookieSegura,
      sameSite: this.cookieSameSite,
      path: '/api/v1/autenticacion',
      maxAge: this.servicio.duracionRefrescoMs,
    });
    return { tokenAcceso: resultado.tokenAcceso, usuario: resultado.usuario };
  }

  private contexto(peticion: Request): ContextoAcceso {
    const agente = peticion.headers['user-agent'];
    return {
      ip: peticion.ip ?? null,
      navegador: typeof agente === 'string' ? agente.slice(0, 200) : null,
    };
  }
}
