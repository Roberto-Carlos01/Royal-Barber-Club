import { Award, Gift, TrendingDown, TrendingUp } from 'lucide-react';
import { useConsulta } from '@/api/consultas';
import type { EstadoPuntos } from '@/tipos/contratos';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Insignia } from '@/componentes/ui/insignia';
import { Destello } from '@/componentes/comunes/ornamentos';
import { fecha, moneda } from '@/lib/utilidades';

export default function PaginaPuntos() {
  const { data, isLoading } = useConsulta<EstadoPuntos>(['puntos', 'mios'], '/mi/puntos');
  if (isLoading || !data) {
    return <Cargando />;
  }
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-4xl">Tarjeta de fidelidad</h1>
      <p className="-mt-1 font-guion text-3xl text-acento">cada visita cuenta</p>
      <div className="relative mt-10 overflow-hidden rounded-3xl bg-bloque p-8 text-bloque-texto shadow-xl sm:p-10">
        <div className="trama-lineas absolute inset-0" />
        <Destello className="absolute right-8 top-8 size-8" titilar />
        <Destello className="absolute bottom-10 right-40 size-4" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="rotulo text-realce">Royal Barber Club</p>
            <p className="mt-8 font-display text-8xl leading-none">{data.saldo}</p>
            <p className="mt-3 text-sm text-bloque-texto/70">puntos disponibles · equivalen a {moneda(data.equivalenteBolivianos)}</p>
          </div>
          {data.esFrecuente && (
            <span className="flex items-center gap-2 rounded-full bg-realce px-4 py-2 text-xs font-semibold text-realce-texto">
              <Award className="size-4" strokeWidth={1.5} /> Cliente frecuente
            </span>
          )}
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-borde/80 bg-superficie p-6 shadow-sm">
          <TrendingUp className="size-5 text-acento" strokeWidth={1.5} />
          <p className="mt-3 font-titulo text-sm">Acumula</p>
          <p className="text-sm text-texto-suave">Ganas 1 punto por cada {moneda(data.bolivianosPorPunto)} consumidos.</p>
        </div>
        <div className="rounded-2xl border border-borde/80 bg-superficie p-6 shadow-sm">
          <Gift className="size-5 text-acento" strokeWidth={1.5} />
          <p className="mt-3 font-titulo text-sm">Canjea</p>
          <p className="text-sm text-texto-suave">Cada punto vale {moneda(data.valorPuntoBolivianos)} de descuento. Pídelo al pagar en caja.</p>
        </div>
      </div>
      <h2 className="mb-4 mt-12 font-display text-3xl">Movimientos</h2>
      {data.movimientos.length === 0 ? (
        <EstadoVacio titulo="Sin movimientos todavía" />
      ) : (
        <div className="divide-y divide-borde rounded-xl border border-borde bg-superficie">
          {data.movimientos.map((movimiento) => (
            <div key={movimiento.id} className="flex items-center justify-between gap-4 px-5 py-3">
              <div className="flex items-center gap-3">
                {movimiento.puntos >= 0 ? <TrendingUp className="size-4 text-exito" /> : <TrendingDown className="size-4 text-peligro" />}
                <div>
                  <p className="text-sm font-semibold">{movimiento.descripcion}</p>
                  <p className="text-xs text-texto-suave">{fecha(movimiento.creadoEn)}</p>
                </div>
              </div>
              <Insignia tono={movimiento.puntos >= 0 ? 'exito' : 'peligro'}>
                {movimiento.puntos >= 0 ? '+' : ''}
                {movimiento.puntos}
              </Insignia>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
