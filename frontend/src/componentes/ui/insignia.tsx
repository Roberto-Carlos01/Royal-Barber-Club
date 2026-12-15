import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utilidades';

const variantesInsignia = cva('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', {
  variants: {
    tono: {
      neutro: 'bg-superficie-2 text-texto-suave',
      primario: 'bg-primario/12 text-primario',
      exito: 'bg-exito/15 text-exito',
      peligro: 'bg-peligro/15 text-peligro',
      aviso: 'bg-aviso/15 text-aviso',
      acento: 'bg-acento/15 text-acento',
    },
  },
  defaultVariants: { tono: 'neutro' },
});

export function Insignia({ className, tono, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof variantesInsignia>) {
  return <span className={cn(variantesInsignia({ tono }), className)} {...props} />;
}

const TONOS_ESTADO: Record<string, VariantProps<typeof variantesInsignia>['tono']> = {
  PENDIENTE: 'aviso',
  CONFIRMADA: 'exito',
  CONFIRMADO: 'exito',
  COMPLETADA: 'primario',
  PAGADA: 'primario',
  CANCELADA: 'peligro',
  RECHAZADO: 'peligro',
  NO_SE_PRESENTO: 'acento',
  EN_CURSO: 'aviso',
  FINALIZADA: 'neutro',
  ACTIVO: 'exito',
  ABIERTA: 'exito',
  CERRADA: 'neutro',
  INACTIVO: 'neutro',
  PERMISO: 'aviso',
  DIA_LIBRE: 'neutro',
  VACACIONES: 'acento',
};

const TEXTOS_ESTADO: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
  CONFIRMADO: 'Confirmado',
  COMPLETADA: 'Completada',
  PAGADA: 'Pagada',
  CANCELADA: 'Cancelada',
  RECHAZADO: 'Rechazado',
  NO_SE_PRESENTO: 'No se presentó',
  EN_CURSO: 'En curso',
  FINALIZADA: 'Finalizada',
  ACTIVO: 'Activo',
  ABIERTA: 'Abierta',
  CERRADA: 'Cerrada',
  INACTIVO: 'Inactivo',
  PERMISO: 'Permiso',
  DIA_LIBRE: 'Día libre',
  VACACIONES: 'Vacaciones',
};

export function InsigniaEstado({ estado }: { estado: string }) {
  return <Insignia tono={TONOS_ESTADO[estado] ?? 'neutro'}>{TEXTOS_ESTADO[estado] ?? estado}</Insignia>;
}
