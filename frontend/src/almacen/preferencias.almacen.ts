import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Tema = 'claro' | 'oscuro';

interface EstadoPreferencias {
  tema: Tema;
  sucursalId: string | null;
  menuAbierto: boolean;
  alternarTema: () => void;
  seleccionarSucursal: (sucursalId: string | null) => void;
  alternarMenu: (abierto?: boolean) => void;
}

export const usePreferencias = create<EstadoPreferencias>()(
  persist(
    (establecer, obtener) => ({
      tema: 'claro',
      sucursalId: null,
      menuAbierto: false,
      alternarTema: () => establecer({ tema: obtener().tema === 'oscuro' ? 'claro' : 'oscuro' }),
      seleccionarSucursal: (sucursalId) => establecer({ sucursalId }),
      alternarMenu: (abierto) => establecer({ menuAbierto: abierto ?? !obtener().menuAbierto }),
    }),
    {
      name: 'royal-barber-preferencias',
      version: 2,
      migrate: (persistido) => ({ sucursalId: (persistido as { sucursalId?: string | null }).sucursalId ?? null, tema: 'claro' as Tema }),
      partialize: (estado) => ({ tema: estado.tema, sucursalId: estado.sucursalId }),
    },
  ),
);
