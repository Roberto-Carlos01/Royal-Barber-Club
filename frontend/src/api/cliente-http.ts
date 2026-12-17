import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useSesion } from '@/almacen/sesion.almacen';
import { URL_BASE_API } from '@/lib/utilidades';
import type { ErrorApi, RespuestaSesion } from '@/tipos/contratos';

export const http = axios.create({
  baseURL: `${URL_BASE_API}/api/v1`,
  withCredentials: true,
});

http.interceptors.request.use((configuracion) => {
  const token = useSesion.getState().tokenAcceso;
  if (token) {
    configuracion.headers.Authorization = `Bearer ${token}`;
  }
  return configuracion;
});

let refrescoEnCurso: Promise<string | null> | null = null;

async function refrescarToken(): Promise<string | null> {
  try {
    const { data } = await axios.post<RespuestaSesion>(`${URL_BASE_API}/api/v1/autenticacion/refrescar`, null, { withCredentials: true });
    useSesion.getState().iniciar(data.tokenAcceso, data.usuario);
    return data.tokenAcceso;
  } catch {
    useSesion.getState().cerrar();
    return null;
  }
}

http.interceptors.response.use(
  (respuesta) => respuesta,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { reintentado?: boolean }) | undefined;
    const esAutenticacion = original?.url?.startsWith('/autenticacion/');
    if (error.response?.status === 401 && original && !original.reintentado && !esAutenticacion) {
      original.reintentado = true;
      refrescoEnCurso ??= refrescarToken().finally(() => {
        refrescoEnCurso = null;
      });
      const nuevoToken = await refrescoEnCurso;
      if (nuevoToken) {
        original.headers.Authorization = `Bearer ${nuevoToken}`;
        return http(original);
      }
    }
    return Promise.reject(error);
  },
);

export function mensajeError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'No hay conexión con el servidor';
    }
    const cuerpo = error.response.data as ErrorApi | undefined;
    if (cuerpo?.errores?.length) {
      return cuerpo.errores.map((detalle) => detalle.mensaje).join('. ');
    }
    return cuerpo?.mensaje ?? 'Ocurrió un error inesperado';
  }
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado';
}

export function limpiarParametros<T extends Record<string, unknown>>(parametros: T) {
  return Object.fromEntries(
    Object.entries(parametros).filter(([, valor]) => valor !== undefined && valor !== null && valor !== ''),
  ) as Partial<T>;
}
