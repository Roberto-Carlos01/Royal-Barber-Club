import { useNavigate } from 'react-router-dom';
import { KeyRound, LayoutDashboard, LogOut, Moon, Sun, User } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Menu, OpcionMenu, SeparadorMenu } from '@/componentes/ui/menu';
import { Avatar } from './avatar';
import { useSesion, esPersonal } from '@/almacen/sesion.almacen';
import { usePreferencias } from '@/almacen/preferencias.almacen';
import { http } from '@/api/cliente-http';
import { cn } from '@/lib/utilidades';

const NOMBRES_ROL = { ADMINISTRADOR: 'Administrador', ENCARGADO: 'Encargado', BARBERO: 'Barbero', CLIENTE: 'Cliente' };

export function MenuUsuario({ sobreOscuro = false }: { sobreOscuro?: boolean }) {
  const { usuario, cerrar } = useSesion();
  const { tema, alternarTema } = usePreferencias();
  const navegar = useNavigate();
  const cliente = useQueryClient();
  if (!usuario) {
    return null;
  }

  const cerrarSesion = async () => {
    await http.post('/autenticacion/cerrar-sesion').catch(() => undefined);
    cerrar();
    cliente.clear();
    navegar('/iniciar-sesion');
  };

  return (
    <Menu
      disparador={
        <button
          className={cn('flex items-center gap-2.5 rounded-full p-0.5 pr-3 transition', sobreOscuro ? 'text-bloque-texto hover:bg-white/10' : 'hover:bg-superficie-2')}
          aria-label="Menú de usuario"
        >
          <Avatar nombre={usuario.nombreCompleto} className={cn('size-9', sobreOscuro && 'bg-realce text-realce-texto')} />
          <span className="hidden text-left leading-tight md:block">
            <span className="block text-sm font-semibold">{usuario.nombreCompleto.split(' ')[0]}</span>
            <span className={cn('block text-xs', sobreOscuro ? 'text-bloque-texto/75' : 'text-texto-suave')}>{NOMBRES_ROL[usuario.rol]}</span>
          </span>
        </button>
      }
    >
      <div className="px-3 py-2">
        <p className="text-sm font-semibold">{usuario.nombreCompleto}</p>
        <p className="text-xs text-texto-suave">{usuario.correo}</p>
      </div>
      <SeparadorMenu />
      {esPersonal(usuario.rol) ? (
        <OpcionMenu onSelect={() => navegar('/panel')}>
          <LayoutDashboard /> Panel administrativo
        </OpcionMenu>
      ) : (
        <OpcionMenu onSelect={() => navegar('/mi/perfil')}>
          <User /> Mi perfil
        </OpcionMenu>
      )}
      <OpcionMenu onSelect={() => navegar(esPersonal(usuario.rol) ? '/panel/mi-cuenta' : '/mi/perfil')}>
        <KeyRound /> Cambiar contraseña
      </OpcionMenu>
      <OpcionMenu onSelect={alternarTema}>
        {tema === 'oscuro' ? <Sun /> : <Moon />} Tema {tema === 'oscuro' ? 'claro' : 'oscuro'}
      </OpcionMenu>
      <SeparadorMenu />
      <OpcionMenu onSelect={cerrarSesion} className="text-peligro">
        <LogOut /> Cerrar sesión
      </OpcionMenu>
    </Menu>
  );
}
