import { useState } from 'react';
import { Star } from 'lucide-react';
import { useListado, useMutacion, enviar } from '@/api/consultas';
import type { HistorialAtencion } from '@/tipos/contratos';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto } from '@/componentes/ui/entrada';
import { cn, fechaHora, moneda } from '@/lib/utilidades';

export function Estrellas({ valor, alCambiar, tamano = 'size-5' }: { valor: number; alCambiar?: (valor: number) => void; tamano?: string }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((numero) => (
        <button
          key={numero}
          type="button"
          disabled={!alCambiar}
          onClick={() => alCambiar?.(numero)}
          className="disabled:cursor-default"
          aria-label={`${numero} estrellas`}
        >
          <Star className={cn(tamano, numero <= valor ? 'fill-primario text-primario' : 'text-borde')} />
        </button>
      ))}
    </div>
  );
}

function DialogoValorar({ atencion, alCerrar }: { atencion: HistorialAtencion; alCerrar: () => void }) {
  const [puntuacion, setPuntuacion] = useState(5);
  const [comentario, setComentario] = useState('');
  const valorar = useMutacion(() => enviar.post(`/atenciones/${atencion.id}/valoracion`, { puntuacion, ...(comentario ? { comentario } : {}) }), {
    exito: '¡Gracias por tu valoración!',
    invalidar: [['historial']],
    alTerminar: alCerrar,
  });
  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo="Califica tu atención"
      descripcion={`${atencion.barbero} · ${fechaHora(atencion.fecha)}`}
      ancho="sm"
      pie={
        <Boton cargando={valorar.isPending} onClick={() => valorar.mutate(undefined)}>
          Enviar valoración
        </Boton>
      }
    >
      <div className="flex flex-col items-center gap-4">
        <Estrellas valor={puntuacion} alCambiar={setPuntuacion} tamano="size-9" />
        <AreaTexto placeholder="Cuéntanos tu experiencia (opcional)" value={comentario} maxLength={500} onChange={(evento) => setComentario(evento.target.value)} />
      </div>
    </Dialogo>
  );
}

export default function PaginaHistorial() {
  const [pagina, setPagina] = useState(1);
  const [valorando, setValorando] = useState<HistorialAtencion | null>(null);
  const { data, isLoading } = useListado<HistorialAtencion>(['historial'], '/mi/historial', { pagina, limite: 10 });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-4xl">Mi historial</h1>
      <p className="mb-8 mt-2 text-texto-suave">Todos los servicios que recibiste en Royal Barber Club.</p>
      {isLoading && <Cargando />}
      {data?.datos.length === 0 && <EstadoVacio titulo="Todavía no tienes visitas registradas" />}
      <div className="relative flex flex-col gap-4 border-l-2 border-borde pl-6">
        {data?.datos.map((atencion) => (
          <div key={atencion.id} className="relative rounded-xl border border-borde bg-superficie p-5">
            <span className="absolute -left-[33px] top-6 size-4 rounded-full border-4 border-fondo bg-primario" />
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm text-texto-suave">{fechaHora(atencion.fecha)}</p>
                <p className="font-semibold">
                  {atencion.sucursal} · {atencion.barbero}
                </p>
              </div>
              <p className="font-cifra text-xl">{moneda(atencion.total)}</p>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {atencion.servicios.map((servicio, indice) => (
                <li key={indice} className="rounded-full bg-superficie-2 px-3 py-1 text-xs font-semibold">
                  {servicio.nombre}
                </li>
              ))}
            </ul>
            {atencion.detalles && <p className="mt-3 text-sm text-texto-suave">{atencion.detalles}</p>}
            <div className="mt-4 flex items-center justify-between">
              {atencion.puntuacion ? (
                <div className="flex items-center gap-2">
                  <Estrellas valor={atencion.puntuacion} tamano="size-4" />
                  {atencion.comentario && <span className="text-xs italic text-texto-suave">“{atencion.comentario}”</span>}
                </div>
              ) : atencion.puedeValorar ? (
                <Boton tamano="sm" variante="contorno" onClick={() => setValorando(atencion)}>
                  <Star /> Calificar
                </Boton>
              ) : (
                <span />
              )}
              {atencion.descuento > 0 && <span className="text-xs text-exito">Ahorraste {moneda(atencion.descuento)}</span>}
            </div>
          </div>
        ))}
      </div>
      <Paginador meta={data?.meta} alCambiar={setPagina} />
      {valorando && <DialogoValorar atencion={valorando} alCerrar={() => setValorando(null)} />}
    </div>
  );
}
