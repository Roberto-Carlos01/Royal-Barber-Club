import { useConsulta, useListado } from '@/api/consultas';
import type { Combo, Empleado, Servicio } from '@/tipos/contratos';

export function useServiciosPublicos() {
  return useListado<Servicio>(['servicios', 'publicos'], '/servicios', { soloActivos: true, limite: 100 });
}

export function useCombosPublicos() {
  return useListado<Combo>(['combos', 'publicos'], '/combos', { soloActivos: true, limite: 100 });
}

export function useBarberosPublicos(sucursalId?: string) {
  return useConsulta<Empleado[]>(['barberos', 'publicos'], '/publico/barberos', { sucursalId });
}
