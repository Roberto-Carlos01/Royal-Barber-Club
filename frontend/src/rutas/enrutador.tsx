import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Link } from 'react-router-dom';
import { DisenoPortal } from '@/disenos/diseno-portal';
import { DisenoAdministrativo } from '@/disenos/diseno-administrativo';
import { RutaProtegida } from './ruta-protegida';
import { Cargando } from '@/componentes/comunes/estados';
import { Boton } from '@/componentes/ui/boton';

function perezosa(cargador: () => Promise<{ default: ComponentType }>) {
  const Componente = lazy(cargador);
  return (
    <Suspense fallback={<Cargando />}>
      <Componente />
    </Suspense>
  );
}

function PaginaNoEncontrada() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="font-display text-7xl text-primario">404</p>
      <p className="text-texto-suave">La página que buscas no existe.</p>
      <Boton comoHijo>
        <Link to="/">Volver al inicio</Link>
      </Boton>
    </div>
  );
}

const GESTION = ['ADMINISTRADOR', 'ENCARGADO'] as const;

export const enrutador = createBrowserRouter([
  { path: '/iniciar-sesion', element: perezosa(() => import('@/funcionalidades/autenticacion/paginas/iniciar-sesion')) },
  { path: '/registro', element: perezosa(() => import('@/funcionalidades/autenticacion/paginas/registro')) },
  {
    path: '/olvide-contrasena',
    element: perezosa(() => import('@/funcionalidades/autenticacion/paginas/recuperacion').then((m) => ({ default: m.PaginaOlvideContrasena }))),
  },
  {
    path: '/restablecer-contrasena',
    element: perezosa(() => import('@/funcionalidades/autenticacion/paginas/recuperacion').then((m) => ({ default: m.PaginaRestablecerContrasena }))),
  },
  {
    path: '/verificar-correo',
    element: perezosa(() => import('@/funcionalidades/autenticacion/paginas/recuperacion').then((m) => ({ default: m.PaginaVerificarCorreo }))),
  },
  {
    element: <DisenoPortal />,
    children: [
      { path: '/', element: perezosa(() => import('@/funcionalidades/portal/paginas/inicio')) },
      { path: '/servicios', element: perezosa(() => import('@/funcionalidades/portal/paginas/catalogo')) },
      { path: '/reservar', element: perezosa(() => import('@/funcionalidades/portal/paginas/reservar')) },
      {
        element: <RutaProtegida roles={['CLIENTE']} />,
        children: [
          { path: '/mi/citas', element: perezosa(() => import('@/funcionalidades/portal/paginas/mis-citas')) },
          { path: '/mi/citas/:id', element: perezosa(() => import('@/funcionalidades/portal/paginas/detalle-cita')) },
          { path: '/mi/historial', element: perezosa(() => import('@/funcionalidades/portal/paginas/historial')) },
          { path: '/mi/puntos', element: perezosa(() => import('@/funcionalidades/portal/paginas/puntos')) },
          { path: '/mi/perfil', element: perezosa(() => import('@/funcionalidades/portal/paginas/perfil')) },
        ],
      },
      { path: '*', element: <PaginaNoEncontrada /> },
    ],
  },
  {
    path: '/panel',
    element: <RutaProtegida roles={['ADMINISTRADOR', 'ENCARGADO', 'BARBERO']} />,
    children: [
      {
        element: <DisenoAdministrativo />,
        children: [
          { index: true, element: perezosa(() => import('@/funcionalidades/panel/paginas/panel')) },
          { path: 'mi-cuenta', element: perezosa(() => import('@/funcionalidades/panel/paginas/mi-cuenta')) },
          { path: 'agenda', element: perezosa(() => import('@/funcionalidades/agenda/paginas/agenda')) },
          { path: 'citas', element: perezosa(() => import('@/funcionalidades/citas/paginas/citas')) },
          { path: 'atenciones', element: perezosa(() => import('@/funcionalidades/atenciones/paginas/atenciones')) },
          { path: 'atenciones/:id', element: perezosa(() => import('@/funcionalidades/atenciones/paginas/detalle-atencion')) },
          { path: 'ventas', element: perezosa(() => import('@/funcionalidades/ventas/paginas/ventas')) },
          { path: 'clientes', element: perezosa(() => import('@/funcionalidades/clientes/paginas/clientes')) },
          { path: 'clientes/:id', element: perezosa(() => import('@/funcionalidades/clientes/paginas/detalle-cliente')) },
          { path: 'asistencia', element: perezosa(() => import('@/funcionalidades/empleados/paginas/asistencia')) },
          { path: 'comisiones', element: perezosa(() => import('@/funcionalidades/comisiones/paginas/comisiones')) },
          { path: 'capacitaciones', element: perezosa(() => import('@/funcionalidades/capacitaciones/paginas/capacitaciones')) },
          {
            element: <RutaProtegida roles={[...GESTION]} />,
            children: [
              { path: 'pagos', element: perezosa(() => import('@/funcionalidades/pagos/paginas/pagos')) },
              { path: 'caja', element: perezosa(() => import('@/funcionalidades/cajas/paginas/caja')) },
              { path: 'empleados', element: perezosa(() => import('@/funcionalidades/empleados/paginas/empleados')) },
              { path: 'empleados/:id', element: perezosa(() => import('@/funcionalidades/empleados/paginas/detalle-empleado')) },
              { path: 'catalogo', element: perezosa(() => import('@/funcionalidades/catalogo/paginas/catalogo')) },
              { path: 'inventario', element: perezosa(() => import('@/funcionalidades/inventario/paginas/inventario')) },
              { path: 'reportes', element: perezosa(() => import('@/funcionalidades/reportes/paginas/reportes')) },
            ],
          },
          {
            element: <RutaProtegida roles={['ADMINISTRADOR']} />,
            children: [
              { path: 'sucursales', element: perezosa(() => import('@/funcionalidades/configuracion/paginas/sucursales')) },
              { path: 'configuracion', element: perezosa(() => import('@/funcionalidades/configuracion/paginas/configuracion')) },
              { path: 'auditoria', element: perezosa(() => import('@/funcionalidades/configuracion/paginas/auditoria')) },
            ],
          },
          { path: '*', element: <PaginaNoEncontrada /> },
        ],
      },
    ],
  },
]);
