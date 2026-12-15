import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

export const ZONA_HORARIA = 'America/La_Paz';

export function ahoraLocal() {
  return dayjs().tz(ZONA_HORARIA);
}

export function fechaLocal(fecha: string | Date) {
  return dayjs(fecha).tz(ZONA_HORARIA);
}

export function combinarFechaHora(fecha: string, hora: string): Date {
  return dayjs.tz(`${fecha} ${hora}`, ZONA_HORARIA).toDate();
}

export function inicioDelDia(fecha: string): Date {
  return dayjs.tz(fecha, ZONA_HORARIA).startOf('day').toDate();
}

export function finDelDia(fecha: string): Date {
  return dayjs.tz(fecha, ZONA_HORARIA).endOf('day').toDate();
}

export function horaAMinutos(hora: string): number {
  const [horas, minutos] = hora.split(':').map(Number);
  return horas * 60 + minutos;
}

export function minutosAHora(minutos: number): string {
  const horas = Math.floor(minutos / 60).toString().padStart(2, '0');
  const resto = (minutos % 60).toString().padStart(2, '0');
  return `${horas}:${resto}`;
}

export { dayjs };
