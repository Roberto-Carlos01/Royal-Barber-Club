import { Rol } from '../enumeraciones/rol.enum';

export interface UsuarioSesion {
  id: string;
  correo: string;
  nombreUsuario: string;
  nombreCompleto: string;
  rol: Rol;
  sucursalId?: string | null;
  empleadoId?: string | null;
  clienteId?: string | null;
}
