import {
  BarChart3,
  Boxes,
  CalendarDays,
  CalendarCheck,
  ClipboardList,
  Clock,
  Coins,
  GraduationCap,
  HandCoins,
  LayoutDashboard,
  Scissors,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { Rol } from '@/tipos/contratos';

export interface EnlacePanel {
  a: string;
  texto: string;
  icono: LucideIcon;
  roles: Rol[];
}

export interface GrupoPanel {
  titulo: string;
  enlaces: EnlacePanel[];
}

const TODOS: Rol[] = ['ADMINISTRADOR', 'ENCARGADO', 'BARBERO'];
const GESTION: Rol[] = ['ADMINISTRADOR', 'ENCARGADO'];
const ADMIN: Rol[] = ['ADMINISTRADOR'];

export const NAVEGACION_PANEL: GrupoPanel[] = [
  {
    titulo: 'Operación',
    enlaces: [
      { a: '/panel', texto: 'Inicio', icono: LayoutDashboard, roles: TODOS },
      { a: '/panel/agenda', texto: 'Agenda', icono: CalendarDays, roles: TODOS },
      { a: '/panel/citas', texto: 'Citas', icono: CalendarCheck, roles: TODOS },
      { a: '/panel/atenciones', texto: 'Atenciones', icono: Scissors, roles: TODOS },
      { a: '/panel/pagos', texto: 'Pagos QR', icono: HandCoins, roles: GESTION },
      { a: '/panel/caja', texto: 'Caja', icono: Wallet, roles: GESTION },
      { a: '/panel/ventas', texto: 'Ventas', icono: ShoppingBag, roles: TODOS },
    ],
  },
  {
    titulo: 'Personas',
    enlaces: [
      { a: '/panel/clientes', texto: 'Clientes', icono: Users, roles: TODOS },
      { a: '/panel/empleados', texto: 'Empleados', icono: UserCog, roles: GESTION },
      { a: '/panel/asistencia', texto: 'Asistencia y ausencias', icono: Clock, roles: TODOS },
      { a: '/panel/comisiones', texto: 'Comisiones', icono: Coins, roles: TODOS },
      { a: '/panel/capacitaciones', texto: 'Capacitaciones', icono: GraduationCap, roles: TODOS },
    ],
  },
  {
    titulo: 'Negocio',
    enlaces: [
      { a: '/panel/catalogo', texto: 'Servicios y combos', icono: ClipboardList, roles: GESTION },
      { a: '/panel/inventario', texto: 'Inventario', icono: Boxes, roles: GESTION },
      { a: '/panel/reportes', texto: 'Reportes', icono: BarChart3, roles: GESTION },
    ],
  },
  {
    titulo: 'Administración',
    enlaces: [
      { a: '/panel/sucursales', texto: 'Sucursales', icono: Store, roles: ADMIN },
      { a: '/panel/configuracion', texto: 'Configuración', icono: Settings, roles: ADMIN },
      { a: '/panel/auditoria', texto: 'Auditoría', icono: ShieldCheck, roles: ADMIN },
    ],
  },
];
