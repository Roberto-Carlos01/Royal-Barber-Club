import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utilidades';
import { mensajeError } from '@/api/cliente-http';

export function Cargando({ texto = 'Cargando…', className }: { texto?: string; className?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-2 py-12 text-sm text-texto-suave', className)}>
      <Loader2 className="size-5 animate-spin text-primario" />
      {texto}
    </div>
  );
}

export function EstadoVacio({ titulo, descripcion, accion }: { titulo: string; descripcion?: string; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-borde px-6 py-12 text-center">
      <Inbox className="size-8 text-texto-suave" strokeWidth={1.25} />
      <p className="font-semibold">{titulo}</p>
      {descripcion && <p className="max-w-sm text-sm text-texto-suave">{descripcion}</p>}
      {accion && <div className="mt-2">{accion}</div>}
    </div>
  );
}

export function MensajeError({ error }: { error: unknown }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-peligro/40 bg-peligro/10 px-4 py-3 text-sm text-peligro">
      <AlertTriangle className="size-4 shrink-0" />
      {mensajeError(error)}
    </div>
  );
}

export function Esqueleto({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-superficie-2', className)} />;
}
