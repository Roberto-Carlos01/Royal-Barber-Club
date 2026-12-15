import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UsuarioSesion } from '../interfaces/usuario-sesion.interface';

export const UsuarioActual = createParamDecorator(
  (_datos: unknown, contexto: ExecutionContext): UsuarioSesion => {
    const peticion = contexto.switchToHttp().getRequest();
    return peticion.user as UsuarioSesion;
  },
);
