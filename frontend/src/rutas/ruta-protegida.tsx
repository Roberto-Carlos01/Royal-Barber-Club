import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSesion } from '@/almacen/sesion.almacen';
import type { Rol } from '@/tipos/contratos';

export function RutaProtegida({ roles }: { roles?: Rol[] }) {
  const usuario = useSesion((estado) => estado.usuario);
  const ubicacion = useLocation();
  if (!usuario) {
    return <Navigate to="/iniciar-sesion" replace state={{ desde: ubicacion.pathname }} />;
  }
  if (roles && !roles.includes(usuario.rol)) {
    return <Navigate to={usuario.rol === 'CLIENTE' ? '/' : '/panel'} replace />;
  }
  return <Outlet />;
}
