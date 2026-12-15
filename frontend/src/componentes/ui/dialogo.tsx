import type { ReactNode } from 'react';
import * as PrimitivaDialogo from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utilidades';

interface PropiedadesDialogo {
  abierto: boolean;
  alCambiar: (abierto: boolean) => void;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
  pie?: ReactNode;
  ancho?: 'sm' | 'md' | 'lg' | 'xl';
}

const ANCHOS = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

export function Dialogo({ abierto, alCambiar, titulo, descripcion, children, pie, ancho = 'md' }: PropiedadesDialogo) {
  return (
    <PrimitivaDialogo.Root open={abierto} onOpenChange={alCambiar}>
      <PrimitivaDialogo.Portal>
        <PrimitivaDialogo.Overlay className="fixed inset-0 z-50 bg-pino-noche/60 backdrop-blur-[2px]" />
        <PrimitivaDialogo.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-md border border-borde bg-superficie shadow-2xl animar-aparicion',
            ANCHOS[ancho],
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-borde p-5">
            <div>
              <PrimitivaDialogo.Title className="font-display text-2xl">{titulo}</PrimitivaDialogo.Title>
              {descripcion ? (
                <PrimitivaDialogo.Description className="mt-1 text-sm text-texto-suave">{descripcion}</PrimitivaDialogo.Description>
              ) : (
                <PrimitivaDialogo.Description className="sr-only">{titulo}</PrimitivaDialogo.Description>
              )}
            </div>
            <PrimitivaDialogo.Close className="rounded-md p-1 text-texto-suave hover:bg-superficie-2 hover:text-texto" aria-label="Cerrar">
              <X className="size-5" />
            </PrimitivaDialogo.Close>
          </div>
          <div className="overflow-y-auto p-5">{children}</div>
          {pie && <div className="flex flex-wrap justify-end gap-2 border-t border-borde p-4">{pie}</div>}
        </PrimitivaDialogo.Content>
      </PrimitivaDialogo.Portal>
    </PrimitivaDialogo.Root>
  );
}
