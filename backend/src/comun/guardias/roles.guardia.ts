import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CLAVE_ROLES } from '../decoradores/roles.decorador';
import { CLAVE_PUBLICO } from '../decoradores/publico.decorador';
import { Rol } from '../enumeraciones/rol.enum';
import { UsuarioSesion } from '../interfaces/usuario-sesion.interface';

@Injectable()
export class RolesGuardia implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    const objetivos = [contexto.getHandler(), contexto.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(CLAVE_PUBLICO, objetivos)) {
      return true;
    }
    const rolesRequeridos = this.reflector.getAllAndOverride<Rol[]>(CLAVE_ROLES, objetivos);
    if (!rolesRequeridos || rolesRequeridos.length === 0) {
      return true;
    }
    const usuario: UsuarioSesion = contexto.switchToHttp().getRequest().user;
    if (!usuario || !rolesRequeridos.includes(usuario.rol)) {
      throw new ForbiddenException('No tiene permisos para realizar esta acción');
    }
    return true;
  }
}
