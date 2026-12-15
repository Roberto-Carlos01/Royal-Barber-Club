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
  primario: 'bg-realce/12 text-acento',
  exito: 'bg-exito/12 text-exito',
  aviso: 'bg-aviso/12 text-aviso',
  peligro: 'bg-peligro/12 text-peligro',
};

export function TarjetaMetrica({ titulo, valor, icono: Icono, detalle, tono = 'primario' }: PropiedadesMetrica) {
  return (
    <Tarjeta className="animar-aparicion relative overflow-hidden p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="rotulo text-texto-suave">{titulo}</p>
          <p className="mt-3 font-cifra text-[28px] leading-none">{valor}</p>
          {detalle && <p className="mt-2 text-xs text-texto-suave">{detalle}</p>}
        </div>
        <div className={cn('rounded-2xl p-3', TONOS[tono])}>
          <Icono className="size-5" />
        </div>
      </div>
    </Tarjeta>
  );
}
