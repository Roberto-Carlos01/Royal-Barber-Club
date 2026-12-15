import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, ChevronRight, MapPin } from 'lucide-react';
import { useListado } from '@/api/consultas';
import type { Cita } from '@/tipos/contratos';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { Boton } from '@/componentes/ui/boton';
import { Paginador } from '@/componentes/comunes/paginador';
import { dayjs, moneda } from '@/lib/utilidades';

export default function PaginaMisCitas() {
  const [pagina, setPagina] = useState(1);
  const { data, isLoading } = useListado<Cita>(['citas', 'mias'], '/mi/citas', { pagina, limite: 10 });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Mis citas</h1>
          <p className="mt-2 text-texto-suave">Revisa, reprograma o cancela tus reservas.</p>
        </div>
        <Boton comoHijo>
          <Link to="/reservar">
            <CalendarPlus /> Nueva
          </Link>
        </Boton>
      </div>
      {isLoading && <Cargando />}
      {data?.datos.length === 0 && (
        <EstadoVacio
          titulo="Aún no tienes citas"
          descripcion="Reserva tu primera cita en línea."
          accion={
            <Boton comoHijo>
              <Link to="/reservar">Reservar</Link>
            </Boton>
          }
        />
      )}
      <div className="flex flex-col gap-3">
        {data?.datos.map((cita) => (
          <Link
            key={cita.id}
            to={`/mi/citas/${cita.id}`}
            className="flex items-center gap-4 rounded-2xl border border-borde bg-superficie p-4 shadow-sm transition hover:border-texto/40 hover:shadow-md"
          >
            <div className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-bloque py-2 text-bloque-texto">
              <span className="text-xs font-bold uppercase text-realce">{dayjs(cita.inicio).format('MMM')}</span>
              <span className="font-cifra text-2xl">{dayjs(cita.inicio).format('D')}</span>
              <span className="text-xs">{dayjs(cita.inicio).format('HH:mm')}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <InsigniaEstado estado={cita.estado} />
                <span className="font-mono text-xs text-texto-suave">{cita.codigoReferencia}</span>
              </div>
              <p className="mt-1 truncate font-semibold">{cita.detallesServicio.map((detalle) => detalle.nombre).join(', ')}</p>
              <p className="flex items-center gap-1 text-sm text-texto-suave">
                <MapPin className="size-3.5" /> {cita.sucursal.nombre} · {cita.barbero.nombreCompleto}
              </p>
            </div>
            <div className="text-right">
              <p className="font-cifra text-lg">{moneda(cita.precioTotal)}</p>
              <ChevronRight className="ml-auto size-5 text-texto-suave" />
            </div>
          </Link>
        ))}
      </div>
      <Paginador meta={data?.meta} alCambiar={setPagina} />
    </div>
  );
}
