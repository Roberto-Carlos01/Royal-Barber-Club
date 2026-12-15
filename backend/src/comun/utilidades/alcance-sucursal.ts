import { ForbiddenException } from '@nestjs/common';
import { Rol } from '../enumeraciones/rol.enum';
import { UsuarioSesion } from '../interfaces/usuario-sesion.interface';

export function resolverSucursal(usuario: UsuarioSesion, sucursalSolicitada?: string | null): string | undefined {
  if (usuario.rol === Rol.ADMINISTRADOR || usuario.rol === Rol.CLIENTE) {
    return sucursalSolicitada ?? undefined;
  }
  if (!usuario.sucursalId) {
    throw new ForbiddenException('El usuario no tiene una sucursal asignada');
  }
  if (sucursalSolicitada && sucursalSolicitada !== usuario.sucursalId) {
    throw new ForbiddenException('Solo puede operar sobre su sucursal asignada');
  }
  return usuario.sucursalId;
}

export function verificarAccesoSucursal(usuario: UsuarioSesion, sucursalId: string): void {
  if (usuario.rol === Rol.ADMINISTRADOR) {
    return;
  }
  if (usuario.sucursalId !== sucursalId) {
    throw new ForbiddenException('Solo puede operar sobre su sucursal asignada');
  }
}
