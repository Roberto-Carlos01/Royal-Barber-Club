import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';

interface CargaToken extends UsuarioSesion {
  sub: string;
}

@Injectable()
export class JwtEstrategia extends PassportStrategy(Strategy) {
  constructor(configuracion: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configuracion.getOrThrow<string>('JWT_SECRETO_ACCESO'),
    });
  }

  validate(carga: CargaToken): UsuarioSesion {
    return {
      id: carga.sub,
      correo: carga.correo,
      nombreUsuario: carga.nombreUsuario,
      nombreCompleto: carga.nombreCompleto,
      rol: carga.rol,
      sucursalId: carga.sucursalId,
      empleadoId: carga.empleadoId,
      clienteId: carga.clienteId,
    };
  }
}
