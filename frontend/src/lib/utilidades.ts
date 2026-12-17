import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.locale('es');
dayjs.extend(relativeTime);

export function cn(...clases: ClassValue[]) {
  return twMerge(clsx(clases));
}

const formatoMoneda = new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB', minimumFractionDigits: 2 });

export function moneda(valor: number | string | null | undefined) {
  return formatoMoneda.format(Number(valor ?? 0));
}

export function fecha(valor: string | Date | null | undefined, formato = 'DD/MM/YYYY') {
  return valor ? dayjs(valor).format(formato) : '—';
}

export function fechaHora(valor: string | Date | null | undefined) {
  return fecha(valor, 'DD/MM/YYYY HH:mm');
}

export function hora(valor: string | Date | null | undefined) {
  return fecha(valor, 'HH:mm');
}

export function haceTiempo(valor: string | Date) {
  return dayjs(valor).fromNow();
}

export function hoyIso() {
  return dayjs().format('YYYY-MM-DD');
}

export function iniciales(nombre: string) {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join('');
}

export const URL_BASE_API = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export function urlArchivo(ruta: string | null | undefined) {
  if (!ruta) {
    return undefined;
  }
  if (ruta.startsWith('/archivos/') && URL_BASE_API) {
    return `${URL_BASE_API}${ruta}`;
  }
  return ruta;
}

export const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export function descargarArchivo(contenido: BlobPart, nombre: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}

export { dayjs };
