import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utilidades';

export function Tarjeta({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-borde/80 bg-superficie shadow-sm transition-shadow', className)} {...props} />;
}

export function EncabezadoTarjeta({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 p-5 pb-3', className)} {...props} />;
}

export function TituloTarjeta({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('font-titulo text-sm leading-tight', className)} {...props} />;
}

export function DescripcionTarjeta({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-texto-suave', className)} {...props} />;
}

export function ContenidoTarjeta({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5 pt-2', className)} {...props} />;
}
