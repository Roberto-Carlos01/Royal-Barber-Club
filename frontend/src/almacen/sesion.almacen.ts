import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Rol, UsuarioSesion } from '@/tipos/contratos';

interface EstadoSesion {
  tokenAcceso: string | null;
  usuario: UsuarioSesion | null;
  iniciar: (tokenAcceso: string, usuario: UsuarioSesion) => void;
  actualizarToken: (tokenAcceso: string) => void;
  cerrar: () => void;
  tieneRol: (...roles: Rol[]) => boolean;
}

export const useSesion = create<EstadoSesion>()(
  persist(
    (establecer, obtener) => ({
      tokenAcceso: null,
      usuario: null,
      iniciar: (tokenAcceso, usuario) => establecer({ tokenAcceso, usuario }),
      actualizarToken: (tokenAcceso) => establecer({ tokenAcceso }),
      cerrar: () => establecer({ tokenAcceso: null, usuario: null }),
      tieneRol: (...roles) => {
        const rol = obtener().usuario?.rol;
        return Boolean(rol && roles.includes(rol));
      },
    }),
    { name: 'royal-barber-sesion' },
  ),
);

export const esPersonal = (rol?: Rol | null) => rol === 'ADMINISTRADOR' || rol === 'ENCARGADO' || rol === 'BARBERO';
