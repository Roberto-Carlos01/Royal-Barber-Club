import type { Combo, Servicio } from '@/tipos/contratos';
import { cn, moneda } from '@/lib/utilidades';

interface Propiedades {
  servicios: Servicio[];
  combos: Combo[];
  serviciosIds: string[];
  combosIds: string[];
  alCambiar: (serviciosIds: string[], combosIds: string[]) => void;
}

export function SelectorServicios({ servicios, combos, serviciosIds, combosIds, alCambiar }: Propiedades) {
  const alternar = (lista: string[], id: string) => (lista.includes(id) ? lista.filter((valor) => valor !== id) : [...lista, id]);
  const total =
    servicios.filter((servicio) => serviciosIds.includes(servicio.id)).reduce((suma, servicio) => suma + servicio.precio, 0) +
    combos.filter((combo) => combosIds.includes(combo.id)).reduce((suma, combo) => suma + combo.precioFinal, 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {servicios.map((servicio) => (
          <button
            key={servicio.id}
            type="button"
            onClick={() => alCambiar(alternar(serviciosIds, servicio.id), combosIds)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm font-semibold transition',
              serviciosIds.includes(servicio.id) ? 'border-primario bg-primario text-primario-texto' : 'border-borde hover:border-primario/60',
            )}
          >
            {servicio.nombre} · {moneda(servicio.precio)}
          </button>
        ))}
        {combos.map((combo) => (
          <button
            key={combo.id}
            type="button"
            onClick={() => alCambiar(serviciosIds, alternar(combosIds, combo.id))}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm font-semibold transition',
              combosIds.includes(combo.id) ? 'border-acento bg-acento text-white' : 'border-acento/40 text-acento hover:border-acento',
            )}
          >
            {combo.nombre} · {moneda(combo.precioFinal)}
          </button>
        ))}
      </div>
      <p className="text-right text-sm">
        Total estimado: <span className="font-cifra text-lg">{moneda(total)}</span>
      </p>
    </div>
  );
}
