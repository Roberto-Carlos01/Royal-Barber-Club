import type { ReactNode } from 'react';
import { cn } from '@/lib/utilidades';
import { Etiqueta } from '@/componentes/ui/entrada';

interface PropiedadesCampo {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
}

export function Campo({ etiqueta, error, ayuda, children, className, htmlFor }: PropiedadesCampo) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Etiqueta htmlFor={htmlFor}>{etiqueta}</Etiqueta>
      {children}
      {error ? <p className="text-xs font-medium text-peligro">{error}</p> : ayuda && <p className="text-xs text-texto-suave">{ayuda}</p>}
    </div>
  );
}
