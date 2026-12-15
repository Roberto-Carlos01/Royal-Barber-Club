import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCombosPublicos, useServiciosPublicos } from '../api';
import { TarjetaServicioFoto } from '../componentes/tarjeta-servicio';
import { DialogoDetalleServicio } from '../componentes/dialogo-detalle-servicio';
import { Cargando } from '@/componentes/comunes/estados';
import { Destello, EncabezadoSeccion } from '@/componentes/comunes/ornamentos';
import { Boton } from '@/componentes/ui/boton';
import type { Combo, Servicio } from '@/tipos/contratos';

export default function PaginaCatalogo() {
  const { data: servicios, isLoading } = useServiciosPublicos();
  const { data: combos } = useCombosPublicos();
  const [detalle, setDetalle] = useState<{ servicio?: Servicio; combo?: Combo } | null>(null);
  const categorias = [...new Set(servicios?.datos.map((servicio) => servicio.categoria ?? 'Otros'))];

  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <EncabezadoSeccion titulo="Servicios" guion="y precios" descripcion="Precios en bolivianos. La duración es aproximada y puede variar según el estilo." />
        <Destello className="absolute right-1/3 top-0 size-10 max-sm:hidden" titilar />
        <Boton comoHijo variante="realce" tamano="lg">
          <Link to="/reservar">Reservar cita</Link>
        </Boton>
      </div>
      {isLoading && <Cargando />}
      {categorias.map((categoria) => (
        <section key={categoria} className="mt-16">
          <h2 className="mb-6 flex items-center gap-4 font-display text-3xl">
            {categoria}
            <span className="h-px flex-1 bg-texto/15" />
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {servicios?.datos
              .filter((servicio) => (servicio.categoria ?? 'Otros') === categoria)
              .map((servicio) => (
                <TarjetaServicioFoto key={servicio.id} servicio={servicio} alVerDetalle={() => setDetalle({ servicio })} />
              ))}
          </div>
        </section>
      ))}
      {Boolean(combos?.datos.length) && (
        <section className="relative mt-20 rounded-3xl bg-bloque px-6 pb-8 pt-10 shadow-xl sm:px-10">
          <h2 className="mb-8 font-display text-3xl text-bloque-texto">
            Combos <span className="font-guion text-4xl normal-case text-realce">y promociones</span>
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {combos?.datos.map((combo) => (
              <TarjetaServicioFoto key={combo.id} combo={combo} alVerDetalle={() => setDetalle({ combo })} />
            ))}
          </div>
        </section>
      )}
      {detalle && <DialogoDetalleServicio servicio={detalle.servicio} combo={detalle.combo} alCerrar={() => setDetalle(null)} />}
    </div>
  );
}
