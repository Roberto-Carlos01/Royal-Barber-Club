import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Boton } from '@/componentes/ui/boton';
import type { Paginado } from '@/tipos/contratos';

export function Paginador({ meta, alCambiar }: { meta?: Paginado<unknown>['meta']; alCambiar: (pagina: number) => void }) {
  if (!meta || meta.totalPaginas <= 1) {
    return meta ? <p className="px-4 py-3 text-xs text-texto-suave">{meta.total} registros</p> : null;
  }
  return (
    <div className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
      <span className="text-xs text-texto-suave">
        Página {meta.pagina} de {meta.totalPaginas} · {meta.total} registros
      </span>
      <div className="flex gap-1">
        <Boton variante="contorno" tamano="icono" disabled={meta.pagina <= 1} onClick={() => alCambiar(meta.pagina - 1)} aria-label="Página anterior">
          <ChevronLeft />
        </Boton>
        <Boton
          variante="contorno"
          tamano="icono"
          disabled={meta.pagina >= meta.totalPaginas}
          onClick={() => alCambiar(meta.pagina + 1)}
          aria-label="Página siguiente"
        >
          <ChevronRight />
        </Boton>
      </div>
    </div>
  );
}
