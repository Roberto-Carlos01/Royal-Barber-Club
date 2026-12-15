import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { CloudOff, ExternalLink, Menu as IconoMenu, RefreshCw } from 'lucide-react';
import { Logo } from '@/componentes/comunes/logo';
import { MenuUsuario } from '@/componentes/comunes/menu-usuario';
import { CampanaNotificaciones } from '@/componentes/comunes/campana-notificaciones';
import { Selector } from '@/componentes/ui/entrada';
import { useSesion } from '@/almacen/sesion.almacen';
import { usePreferencias } from '@/almacen/preferencias.almacen';
import { useSucursales } from '@/api/consultas';
import { useConexion } from '@/offline/use-conexion';
import { Insignia } from '@/componentes/ui/insignia';
import { cn } from '@/lib/utilidades';
import { NAVEGACION_PANEL } from './navegacion-panel';

const ETIQUETAS_ROL: Record<string, string> = {
  ADMINISTRADOR: 'Administrador',
  ENCARGADO: 'Encargado',
  BARBERO: 'Barbero',
};

function SelectorSucursalGlobal() {
  const usuario = useSesion((estado) => estado.usuario);
  const { sucursalId, seleccionarSucursal } = usePreferencias();
  const { data: sucursales } = useSucursales();
  if (usuario?.rol !== 'ADMINISTRADOR') {
    const propia = sucursales?.find((sucursal) => sucursal.id === usuario?.sucursalId);
    return propia ? <span className="rotulo hidden items-center gap-2 text-texto-suave sm:flex"><span className="size-1.5 rotate-45 bg-realce" />{propia.nombre}</span> : null;
  }
  return (
    <Selector
      value={sucursalId ?? ''}
      onChange={(evento) => seleccionarSucursal(evento.target.value || null)}
      className="h-9 w-40 sm:w-52"
      aria-label="Sucursal"
    >
      <option value="">Todas las sucursales</option>
      {sucursales?.map((sucursal) => (
        <option key={sucursal.id} value={sucursal.id}>
          {sucursal.nombre}
        </option>
      ))}
    </Selector>
  );
}

function IndicadorConexion() {
  const { enLinea, pendientes, sincronizarAhora } = useConexion();
  if (enLinea && pendientes === 0) {
    return null;
  }
  return (
    <button
      onClick={() => void sincronizarAhora()}
      className={cn(
        'flex items-center gap-1.5 rounded-sm px-3 py-1 text-xs font-medium',
        enLinea ? 'bg-aviso/15 text-aviso' : 'bg-peligro/15 text-peligro',
      )}
      title="Registros guardados sin conexión"
    >
      {enLinea ? <RefreshCw className="size-3.5" /> : <CloudOff className="size-3.5" />}
      {enLinea ? `${pendientes} por sincronizar` : `Sin conexión${pendientes ? ` · ${pendientes} pendientes` : ''}`}
    </button>
  );
}

export function DisenoAdministrativo() {
  const usuario = useSesion((estado) => estado.usuario);
  const { menuAbierto, alternarMenu } = usePreferencias();
  const ubicacion = useLocation();

  useEffect(() => {
    alternarMenu(false);
  }, [ubicacion.pathname, alternarMenu]);

  const grupos = NAVEGACION_PANEL.map((grupo) => ({
    ...grupo,
    enlaces: grupo.enlaces.filter((enlace) => usuario && enlace.roles.includes(usuario.rol)),
  })).filter((grupo) => grupo.enlaces.length > 0);

  const barraLateral = (
    <nav className="flex h-full flex-col gap-7 overflow-y-auto px-3 py-6 [scrollbar-width:thin]">
      {grupos.map((grupo) => (
        <div key={grupo.titulo}>
          <p className="rotulo mb-2.5 px-3 text-xs text-realce/90">{grupo.titulo}</p>
          <div className="flex flex-col gap-0.5">
            {grupo.enlaces.map((enlace) => (
              <NavLink
                key={enlace.a}
                to={enlace.a}
                end={enlace.a === '/panel'}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition duration-150',
                    isActive
                      ? 'bg-realce/18 font-semibold text-realce'
                      : 'text-bloque-texto/70 hover:bg-white/[0.06] hover:text-bloque-texto',
                  )
                }
              >
                <enlace.icono className="size-4" strokeWidth={1.5} />
                {enlace.texto}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
      <NavLink to="/" className="rotulo mt-auto flex items-center gap-2 px-3 py-2 text-xs text-bloque-texto/60 hover:text-realce">
        <ExternalLink className="size-3.5" /> Ver portal de clientes
      </NavLink>
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-bloque text-bloque-texto lg:flex">
        <div className="relative flex h-20 items-center border-b border-white/10 px-5">
          <Logo destino="/panel" className="text-bloque-texto" />
        </div>
        {barraLateral}
      </aside>
      {menuAbierto && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => alternarMenu(false)} />
          <aside className="animar-aparicion absolute left-0 top-0 flex h-full w-72 flex-col bg-bloque text-bloque-texto shadow-2xl">
            <div className="flex h-20 items-center border-b border-white/10 px-5">
              <Logo destino="/panel" className="text-bloque-texto" />
            </div>
            {barraLateral}
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-3 border-b border-texto/10 bg-fondo/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-xl p-2 hover:bg-superficie-2 lg:hidden" onClick={() => alternarMenu(true)} aria-label="Abrir menú">
              <IconoMenu className="size-5" />
            </button>
            {usuario?.rol && (
              <Insignia tono="primario" className="hidden sm:inline-flex">
                {ETIQUETAS_ROL[usuario.rol] ?? usuario.rol}
              </Insignia>
            )}
            <SelectorSucursalGlobal />
            <IndicadorConexion />
          </div>
          <div className="flex items-center gap-1">
            <CampanaNotificaciones />
            <MenuUsuario />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
