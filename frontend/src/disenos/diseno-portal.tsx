import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu as IconoMenu, X } from 'lucide-react';
import { Logo } from '@/componentes/comunes/logo';
import { MenuUsuario } from '@/componentes/comunes/menu-usuario';
import { CampanaNotificaciones } from '@/componentes/comunes/campana-notificaciones';
import { useSesion, esPersonal } from '@/almacen/sesion.almacen';
import { cn } from '@/lib/utilidades';

const ENLACES_PUBLICOS = [
  { a: '/', texto: 'Inicio' },
  { a: '/servicios', texto: 'Servicios' },
];

const ENLACES_CLIENTE = [
  { a: '/mi/citas', texto: 'Mis citas' },
  { a: '/mi/historial', texto: 'Historial' },
  { a: '/mi/puntos', texto: 'Mis puntos' },
];

export function DisenoPortal() {
  const usuario = useSesion((estado) => estado.usuario);
  const [menuMovil, setMenuMovil] = useState(false);
  const enlaces = [...ENLACES_PUBLICOS, ...(usuario?.rol === 'CLIENTE' ? ENLACES_CLIENTE : [])];
  const muestraReserva = !usuario || usuario.rol === 'CLIENTE';

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 bg-bloque text-bloque-texto">
        <div className="contenedor flex h-[4.5rem] items-center gap-6">
          <Logo className="shrink-0 text-bloque-texto" />

          <nav aria-label="Principal" className="ml-6 hidden h-full items-stretch gap-1 md:flex lg:ml-10">
            {enlaces.map((enlace) => (
              <NavLink
                key={enlace.a}
                to={enlace.a}
                end={enlace.a === '/'}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center px-4 text-[0.9375rem] font-medium transition-colors duration-150',
                    'after:absolute after:inset-x-4 after:bottom-0 after:h-[3px] after:transition-colors',
                    isActive ? 'text-bloque-texto after:bg-realce' : 'text-bloque-texto/75 after:bg-transparent hover:text-bloque-texto',
                  )
                }
              >
                {enlace.texto}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {usuario ? (
              <>
                {usuario.rol === 'CLIENTE' && <CampanaNotificaciones sobreOscuro />}
                <MenuUsuario sobreOscuro />
              </>
            ) : (
              <Link to="/iniciar-sesion" className="hidden px-3 py-2 text-[0.9375rem] font-medium text-bloque-texto/85 transition hover:text-bloque-texto sm:block">
                Ingresar
              </Link>
            )}
            {muestraReserva && (
              <Link
                to="/reservar"
                className="hidden h-10 items-center rounded-full bg-realce px-5 text-[0.9375rem] font-semibold text-realce-texto transition hover:brightness-95 sm:flex"
              >
                Reservar cita
              </Link>
            )}
            <button
              className="-mr-2 rounded-md p-2.5 md:hidden"
              onClick={() => setMenuMovil(!menuMovil)}
              aria-label={menuMovil ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuMovil}
            >
              {menuMovil ? <X className="size-6" /> : <IconoMenu className="size-6" />}
            </button>
          </div>
        </div>

        {menuMovil && (
          <nav aria-label="Menú móvil" className="border-t border-white/10 pb-4 md:hidden">
            <div className="contenedor flex flex-col">
              {[...enlaces, ...(usuario?.rol === 'CLIENTE' ? [{ a: '/mi/perfil', texto: 'Mi perfil' }] : [])].map((enlace) => (
                <NavLink
                  key={enlace.a}
                  to={enlace.a}
                  end
                  onClick={() => setMenuMovil(false)}
                  className={({ isActive }) =>
                    cn('border-b border-white/10 py-3.5 text-base', isActive ? 'font-semibold text-realce' : 'text-bloque-texto/85')
                  }
                >
                  {enlace.texto}
                </NavLink>
              ))}
              {usuario && esPersonal(usuario.rol) && (
                <NavLink to="/panel" onClick={() => setMenuMovil(false)} className="border-b border-white/10 py-3.5 text-base text-bloque-texto/85">
                  Panel administrativo
                </NavLink>
              )}
              {!usuario && (
                <NavLink to="/iniciar-sesion" onClick={() => setMenuMovil(false)} className="border-b border-white/10 py-3.5 text-base text-bloque-texto/85">
                  Ingresar
                </NavLink>
              )}
              {muestraReserva && (
                <Link
                  to="/reservar"
                  onClick={() => setMenuMovil(false)}
                  className="mt-4 flex h-12 items-center justify-center rounded-xl bg-realce text-base font-semibold text-realce-texto"
                >
                  Reservar cita
                </Link>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-bloque text-bloque-texto">
        <div className="contenedor grid gap-10 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo className="text-bloque-texto" />
            <p className="mt-5 max-w-xs text-[0.9375rem] leading-relaxed text-bloque-texto/80">
              Cortes, barba y afeitado clásico en El Alto. Reserva en línea y paga el adelanto con QR.
            </p>
          </div>
          <div>
            <p className="font-display text-xl">Sucursales</p>
            <p className="mt-3 text-[0.9375rem] text-bloque-texto/80">Senkata, Av. 6 de Marzo</p>
            <p className="mt-1 text-[0.9375rem] text-bloque-texto/80">Villa Adela, Av. Bolivia</p>
          </div>
          <div>
            <p className="font-display text-xl">Tus datos</p>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-bloque-texto/80">
              Los tratamos según la normativa boliviana de protección de datos. Puedes exportarlos o eliminarlos desde tu perfil.
            </p>
          </div>
        </div>
        <p className="border-t border-white/10 py-5 text-center text-sm text-bloque-texto/70">© {new Date().getFullYear()} Royal Barber Club</p>
      </footer>
    </div>
  );
}
