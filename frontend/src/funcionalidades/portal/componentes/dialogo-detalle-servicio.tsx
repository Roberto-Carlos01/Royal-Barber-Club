import { Link } from 'react-router-dom';
import { CalendarPlus, Check, Clock, Sparkles } from 'lucide-react';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { Insignia } from '@/componentes/ui/insignia';
import { moneda } from '@/lib/utilidades';
import type { Combo, Servicio } from '@/tipos/contratos';
import { imagenDe } from '../imagenes';

interface Propiedades {
  servicio?: Servicio;
  combo?: Combo;
  alCerrar: () => void;
}

export function DialogoDetalleServicio({ servicio, combo, alCerrar }: Propiedades) {
  const elemento = servicio ?? combo;
  if (!elemento) {
    return null;
  }

  const titulo = servicio?.nombre ?? combo?.nombre ?? '';
  const descripcion = servicio?.descripcion ?? combo?.descripcion ?? 'Servicio profesional realizado por nuestros barberos.';
  const duracion = servicio?.duracionMinutos ?? combo?.duracionTotal ?? 0;
  const precio = servicio?.precio ?? combo?.precioFinal ?? 0;
  const destino = servicio ? `/reservar?servicio=${servicio.id}` : `/reservar?combo=${combo?.id}`;

  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo={titulo}
      descripcion={servicio ? (servicio.categoria ?? 'Servicio') : `Combo · ${combo?.porcentajeDescuento}% de descuento`}
      ancho="md"
      pie={
        <>
          <Boton variante="contorno" onClick={alCerrar}>
            Cerrar
          </Boton>
          <Boton comoHijo variante="realce">
            <Link to={destino} onClick={alCerrar}>
              <CalendarPlus /> Reservar ahora
            </Link>
          </Boton>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="relative aspect-[16/9] overflow-hidden rounded-2xl">
          <img src={imagenDe(elemento)} alt={titulo} className="foto-editorial size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
              <Clock className="size-3.5" /> {duracion} minutos
            </span>
            {combo && (
              <span className="inline-flex items-center gap-1 rounded-full bg-realce px-3 py-1 text-xs font-semibold text-realce-texto">
                <Sparkles className="size-3.5" /> -{combo.porcentajeDescuento}%
              </span>
            )}
          </div>
        </div>

        <p className="text-sm leading-relaxed text-texto-suave">{descripcion}</p>

        {combo && combo.servicios.length > 0 && (
          <div className="rounded-xl border border-borde bg-superficie-2/50 p-4">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-texto-suave">Incluye</p>
            <ul className="space-y-1.5 text-sm">
              {combo.servicios.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <Check className="size-4 text-acento" /> {item.nombre}
                  </span>
                  <span className="text-xs text-texto-suave">{item.duracionMinutos} min</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl border border-borde bg-superficie-2/60 px-4 py-3">
          <div>
            <p className="text-xs text-texto-suave">Precio</p>
            <div className="flex items-baseline gap-2">
              <span className="font-cifra text-2xl">{moneda(precio)}</span>
              {combo && <span className="text-xs text-texto-suave line-through">{moneda(combo.precioOriginal)}</span>}
            </div>
          </div>
          {servicio?.usaProductos && <Insignia tono="primario">Incluye productos premium</Insignia>}
        </div>
      </div>
    </Dialogo>
  );
}
