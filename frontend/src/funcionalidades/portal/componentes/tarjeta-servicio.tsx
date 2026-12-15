import { Link } from 'react-router-dom';
import { Check, Clock, Eye } from 'lucide-react';
import { cn, moneda } from '@/lib/utilidades';
import type { Combo, Servicio } from '@/tipos/contratos';
import { imagenDe } from '../imagenes';

interface Propiedades {
  servicio?: Servicio;
  combo?: Combo;
  seleccionado?: boolean;
  alSeleccionar?: () => void;
}

function datosDe(servicio?: Servicio, combo?: Combo) {
  return {
    nombre: servicio?.nombre ?? combo?.nombre ?? '',
    descripcion: servicio?.descripcion ?? combo?.descripcion ?? combo?.servicios.map((s) => s.nombre).join(' + '),
    duracion: servicio?.duracionMinutos ?? combo?.duracionTotal ?? 0,
    precio: servicio?.precio ?? combo?.precioFinal ?? 0,
  };
}

export function TarjetaServicio({ servicio, combo, seleccionado, alSeleccionar }: Propiedades) {
  const { nombre, descripcion, duracion, precio } = datosDe(servicio, combo);
  const Contenedor = alSeleccionar ? 'button' : 'div';

  return (
    <Contenedor
      type={alSeleccionar ? 'button' : undefined}
      onClick={alSeleccionar}
      aria-pressed={alSeleccionar ? Boolean(seleccionado) : undefined}
      className={cn(
        'group relative flex h-full flex-col rounded-2xl border p-5 text-left transition duration-150',
        seleccionado ? 'border-bloque bg-bloque text-bloque-texto shadow-md' : 'border-borde/80 bg-superficie hover:shadow-sm',
        alSeleccionar && !seleccionado && 'hover:border-texto/40',
      )}
    >
      {combo && (
        <span className="absolute -top-2.5 right-4 rounded-full bg-realce px-2.5 py-0.5 text-xs font-semibold text-realce-texto">
          -{combo.porcentajeDescuento}%
        </span>
      )}
      {alSeleccionar && (
        <span
          className={cn(
            'absolute right-4 top-4 flex size-5 items-center justify-center rounded-full border transition',
            seleccionado ? 'border-realce bg-realce text-realce-texto' : 'border-borde',
          )}
          aria-hidden
        >
          {seleccionado && <Check className="size-3" strokeWidth={2.5} />}
        </span>
      )}
      <p className={cn('rotulo text-xs', seleccionado ? 'text-realce' : 'text-acento')}>{servicio?.categoria ?? 'Combo'}</p>
      <h3 className="mt-2 pr-6 font-titulo text-sm">{nombre}</h3>
      {descripcion && <p className={cn('mt-1.5 line-clamp-2 flex-1 text-sm', seleccionado ? 'text-bloque-texto/75' : 'text-texto-suave')}>{descripcion}</p>}
      <div className={cn('mt-5 flex items-end justify-between border-t pt-3', seleccionado ? 'border-white/15' : 'border-borde/70')}>
        <span className={cn('flex items-center gap-1.5 text-xs', seleccionado ? 'text-bloque-texto/75' : 'text-texto-suave')}>
          <Clock className="size-3.5" strokeWidth={1.5} /> {duracion} min
        </span>
        <span className="text-right">
          {combo && <span className="block text-xs line-through opacity-60">{moneda(combo.precioOriginal)}</span>}
          <span className="font-cifra text-lg">{moneda(precio)}</span>
        </span>
      </div>
    </Contenedor>
  );
}

export function TarjetaServicioFoto({
  servicio,
  combo,
  className,
  alVerDetalle,
}: {
  servicio?: Servicio;
  combo?: Combo;
  className?: string;
  alVerDetalle?: () => void;
}) {
  const { nombre, duracion, precio } = datosDe(servicio, combo);
  const destino = servicio ? `/reservar?servicio=${servicio.id}` : `/reservar?combo=${combo?.id}`;
  const etiqueta = servicio?.categoria ?? (combo ? `-${combo.porcentajeDescuento}%` : null);

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border border-borde/70 bg-superficie text-texto shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg',
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={imagenDe(servicio ?? combo!)}
          alt={nombre}
          loading="lazy"
          className="foto-editorial size-full object-cover transition duration-500 ease-navaja group-hover:scale-[1.05]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        {etiqueta && (
          <span
            className={cn(
              'absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md',
              combo ? 'bg-realce text-realce-texto' : 'bg-black/55 text-white',
            )}
          >
            {etiqueta}
          </span>
        )}
        {alVerDetalle && (
          <button
            type="button"
            onClick={alVerDetalle}
            aria-label={`Ver detalle de ${nombre}`}
            className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-black/50 text-white opacity-90 backdrop-blur-md transition hover:bg-black/75"
          >
            <Eye className="size-4" />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 min-h-[2lh] text-lg font-semibold leading-snug" title={nombre}>
          {nombre}
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-texto-suave">
          <Clock className="size-4 text-acento" strokeWidth={1.75} /> {duracion} minutos
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="font-cifra text-[1.35rem]">{moneda(precio)}</span>
          <Link
            to={destino}
            aria-label={`Reservar ${nombre}`}
            className="flex h-10 items-center rounded-xl bg-realce px-4 text-[0.9375rem] font-semibold text-realce-texto transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Reservar
          </Link>
        </div>
      </div>
    </article>
  );
}
