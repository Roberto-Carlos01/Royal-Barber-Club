import type { LucideIcon } from 'lucide-react';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { cn } from '@/lib/utilidades';

interface PropiedadesMetrica {
  titulo: string;
  valor: string | number;
  icono: LucideIcon;
  detalle?: string;
  tono?: 'primario' | 'exito' | 'aviso' | 'peligro';
}

const TONOS = {
  primario: 'bg-primario/15 text-primario',
  exito: 'bg-exito/15 text-exito',
  aviso: 'bg-aviso/15 text-aviso',
  peligro: 'bg-peligro/15 text-peligro',
};

export function TarjetaMetrica({ titulo, valor, icono: Icono, detalle, tono = 'primario' }: PropiedadesMetrica) {
  return (
    <Tarjeta className="relative overflow-hidden p-5 animar-aparicion before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-realce">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="rotulo text-texto-suave">{titulo}</p>
          <p className="mt-3 font-cifra text-[28px] leading-none">{valor}</p>
          {detalle && <p className="mt-1 text-xs text-texto-suave">{detalle}</p>}
        </div>
        <div className={cn('rounded-full p-2.5', TONOS[tono])}>
          <Icono className="size-5" />
        </div>
      </div>
    </Tarjeta>
  );
}
