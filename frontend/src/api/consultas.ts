import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { http, limpiarParametros, mensajeError } from './cliente-http';
import type { Paginado, Sucursal } from '@/tipos/contratos';
import { useSesion } from '@/almacen/sesion.almacen';
import { usePreferencias } from '@/almacen/preferencias.almacen';

export function useConsulta<T>(clave: QueryKey, ruta: string, parametros?: Record<string, unknown>, habilitado = true) {
  return useQuery({
    queryKey: [...clave, parametros ?? {}],
    queryFn: async () => (await http.get<T>(ruta, { params: parametros ? limpiarParametros(parametros) : undefined })).data,
    enabled: habilitado,
  });
}

export function useListado<T>(clave: QueryKey, ruta: string, parametros?: Record<string, unknown>, habilitado = true) {
  return useConsulta<Paginado<T>>(clave, ruta, parametros, habilitado);
}

interface OpcionesMutacion<TSalida> {
  invalidar?: QueryKey[];
  exito?: string | ((resultado: TSalida) => string);
  alTerminar?: (resultado: TSalida) => void;
}

export function useMutacion<TEntrada, TSalida = unknown>(
  funcion: (entrada: TEntrada) => Promise<TSalida>,
  opciones: OpcionesMutacion<TSalida> = {},
) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: funcion,
    onSuccess: (resultado) => {
      opciones.invalidar?.forEach((clave) => cliente.invalidateQueries({ queryKey: clave }));
      if (opciones.exito) {
        toast.success(typeof opciones.exito === 'function' ? opciones.exito(resultado) : opciones.exito);
      }
      opciones.alTerminar?.(resultado);
    },
    onError: (error) => {
      toast.error(mensajeError(error));
    },
  });
}

export const enviar = {
  post: async <T>(ruta: string, cuerpo?: unknown) => (await http.post<T>(ruta, cuerpo)).data,
  patch: async <T>(ruta: string, cuerpo?: unknown) => (await http.patch<T>(ruta, cuerpo)).data,
  put: async <T>(ruta: string, cuerpo?: unknown) => (await http.put<T>(ruta, cuerpo)).data,
  eliminar: async <T>(ruta: string) => (await http.delete<T>(ruta)).data,
  archivo: async <T>(ruta: string, archivo: File) => {
    const formulario = new FormData();
    formulario.append('archivo', archivo);
    return (await http.post<T>(ruta, formulario)).data;
  },
};

export function useSucursales() {
  return useQuery({
    queryKey: ['sucursales'],
    queryFn: async () => (await http.get<Sucursal[]>('/sucursales')).data,
    staleTime: 5 * 60 * 1000,
  });
}

export function useSucursalActiva() {
  const usuario = useSesion((estado) => estado.usuario);
  const preferida = usePreferencias((estado) => estado.sucursalId);
  if (usuario?.rol === 'ENCARGADO' || usuario?.rol === 'BARBERO') {
    return usuario.sucursalId ?? undefined;
  }
  return preferida ?? undefined;
}
