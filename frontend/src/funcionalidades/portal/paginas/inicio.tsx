import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, MapPin, Phone } from 'lucide-react';
import { Boton } from '@/componentes/ui/boton';
import { Avatar } from '@/componentes/comunes/avatar';
import { Esqueleto } from '@/componentes/comunes/estados';
import { Destello, EncabezadoSeccion, FotoEnMarco } from '@/componentes/comunes/ornamentos';
import { useSucursales } from '@/api/consultas';
import { DIAS_SEMANA, moneda } from '@/lib/utilidades';
import { useBarberosPublicos, useCombosPublicos, useServiciosPublicos } from '../api';
import { TarjetaServicioFoto } from '../componentes/tarjeta-servicio';
import { DialogoDetalleServicio } from '../componentes/dialogo-detalle-servicio';
import { IMAGENES, imagenDe } from '../imagenes';
import type { Combo, Servicio } from '@/tipos/contratos';

const PASOS = [
  { titulo: 'Elige día, hora y barbero', texto: 'Ves los horarios libres de cada sucursal en tiempo real, sin llamar ni hacer fila.' },
  { titulo: 'Paga el adelanto con QR', texto: 'Escaneas el código desde tu banco y la cita queda confirmada al validar el pago.' },
  { titulo: 'Llega y suma puntos', texto: 'Cada visita acumula puntos que puedes canjear como descuento en caja.' },
];

const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0];

function useCarrusel(dependencia: unknown) {
  const referencia = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState({ inicio: true, fin: false, avance: 0, visible: 1 });

  const medir = useCallback(() => {
    const elemento = referencia.current;
    if (!elemento) {
      return;
    }
    const recorrido = elemento.scrollWidth - elemento.clientWidth;
    setEstado({
      inicio: elemento.scrollLeft <= 4,
      fin: elemento.scrollLeft >= recorrido - 4,
      avance: recorrido > 0 ? elemento.scrollLeft / recorrido : 0,
      visible: elemento.scrollWidth > 0 ? elemento.clientWidth / elemento.scrollWidth : 1,
    });
  }, []);

  useEffect(() => {
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [medir, dependencia]);

  const desplazar = (sentido: number) => {
    const tarjeta = referencia.current?.firstElementChild as HTMLElement | null;
    referencia.current?.scrollBy({ left: sentido * ((tarjeta?.offsetWidth ?? 300) + 24), behavior: 'smooth' });
  };

  return { referencia, estado, medir, desplazar };
}

export default function PaginaInicio() {
  const { data: servicios } = useServiciosPublicos();
  const { data: combos } = useCombosPublicos();
  const { data: sucursales } = useSucursales();
  const { data: barberos } = useBarberosPublicos();
  const [detalle, setDetalle] = useState<{ servicio?: Servicio; combo?: Combo } | null>(null);
  const carrusel = useCarrusel(servicios);
  const precioMinimo = servicios?.datos.length ? Math.min(...servicios.datos.map((servicio) => servicio.precio)) : null;
  const anchoIndicador = Math.min(100, carrusel.estado.visible * 100);

  return (
    <>
      <section className="contenedor grid items-center gap-14 py-14 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] md:gap-16 lg:py-20">
        <div className="relative mx-auto w-full max-w-[30rem] pl-6 sm:pl-10 md:mx-0">
          <FotoEnMarco src={IMAGENES.retrato} alt="Barbero perfilando un degradado con navaja" claseFoto="aspect-[4/5]" />
          <Destello className="absolute -right-5 -top-5 size-12" />
        </div>

        <div className="animar-aparicion">
          <h1 className="font-display text-[clamp(3rem,2rem+4.5vw,5.5rem)] leading-[1.02]">Tu estilo,</h1>
          <p className="-mt-1 font-guion text-[clamp(3.5rem,2.4rem+5vw,6.5rem)] leading-[1.05] text-acento">nuestra firma</p>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-texto-suave sm:text-xl">
            Cortes, barba y afeitado clásico con barberos de oficio en Senkata y Villa Adela. Reserva en un minuto y llega directo al sillón.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Boton comoHijo variante="realce" tamano="lg" className="font-semibold">
              <Link to="/reservar">Reservar cita</Link>
            </Boton>
            <Link to="/servicios" className="text-base font-medium underline decoration-texto/30 underline-offset-[6px] transition hover:decoration-texto">
              Ver servicios y precios
            </Link>
          </div>
          <dl className="mt-12 grid max-w-[34rem] grid-cols-3 border-t border-texto/15 pt-6">
            {[
              { dato: precioMinimo !== null ? `Desde ${moneda(precioMinimo)}` : 'Precios claros', detalle: 'por servicio' },
              { dato: 'Adelanto QR', detalle: 'confirma tu cita' },
              { dato: `${sucursales?.length ?? 2} sucursales`, detalle: 'en El Alto' },
            ].map((item, indice) => (
              <div key={item.detalle} className={indice > 0 ? 'border-l border-texto/15 pl-4 sm:pl-6' : 'pr-4'}>
                <dt className="font-cifra text-base leading-snug sm:text-xl">{item.dato}</dt>
                <dd className="mt-1 text-sm text-texto-suave">{item.detalle}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="servicios" className="scroll-mt-20 overflow-x-clip bg-bloque py-16 text-bloque-texto lg:py-20">
        <div className="contenedor">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.4vw,3.25rem)]">Nuestros servicios</h2>
              <p className="mt-3 max-w-xl text-lg leading-relaxed text-bloque-texto/80">
                Corte, barba y cuidado de la piel con técnica clásica y productos profesionales.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/servicios" className="mr-3 text-base font-medium underline decoration-white/35 underline-offset-[6px] transition hover:decoration-white">
                Ver todos
              </Link>
              {[
                { sentido: -1, Icono: ArrowLeft, etiqueta: 'Servicios anteriores', bloqueado: carrusel.estado.inicio },
                { sentido: 1, Icono: ArrowRight, etiqueta: 'Servicios siguientes', bloqueado: carrusel.estado.fin },
              ].map(({ sentido, Icono, etiqueta, bloqueado }) => (
                <button
                  key={sentido}
                  onClick={() => carrusel.desplazar(sentido)}
                  disabled={bloqueado}
                  aria-label={etiqueta}
                  className="flex size-11 items-center justify-center rounded-full border border-white/35 transition duration-150 hover:bg-white/10 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
                >
                  <Icono className="size-5" strokeWidth={1.5} />
                </button>
              ))}
            </div>
          </div>

          <div
            ref={carrusel.referencia}
            onScroll={carrusel.medir}
            className="mr-[calc(-1*(max(0px,(100vw-80rem)/2)+1.25rem))] mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-2 pr-5 [scrollbar-width:none] sm:mr-[calc(-1*(max(0px,(100vw-80rem)/2)+2rem))] sm:pr-8"
          >
            {servicios
              ? servicios.datos.map((servicio) => (
                  <TarjetaServicioFoto
                    key={servicio.id}
                    servicio={servicio}
                    className="w-[16.5rem] shrink-0 snap-start sm:w-[18rem]"
                    alVerDetalle={() => setDetalle({ servicio })}
                  />
                ))
              : Array.from({ length: 4 }, (_, indice) => (
                  <div key={indice} className="w-[16.5rem] shrink-0 overflow-hidden rounded-2xl bg-superficie sm:w-[18rem]" aria-hidden>
                    <Esqueleto className="aspect-[4/3] rounded-none" />
                    <div className="flex flex-col gap-3 p-5">
                      <Esqueleto className="h-5 w-3/4" />
                      <Esqueleto className="h-4 w-1/3" />
                      <Esqueleto className="mt-5 h-10 w-full" />
                    </div>
                  </div>
                ))}
          </div>

          <div className="mt-8 h-[4px] overflow-hidden rounded-full bg-white/15" aria-hidden>
            <div
              className="h-full rounded-full bg-realce transition-[margin] duration-200"
              style={{ width: `${anchoIndicador}%`, marginLeft: `${carrusel.estado.avance * (100 - anchoIndicador)}%` }}
            />
          </div>
        </div>
      </section>

      {Boolean(combos?.datos.length) && (
        <section className="contenedor py-20">
          <EncabezadoSeccion titulo="Combos" descripcion="Servicios que se llevan mejor juntos, con precio preferente." />
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {combos?.datos.map((combo) => (
              <article key={combo.id} className="grid overflow-hidden rounded-2xl border border-texto/10 bg-superficie shadow-sm transition hover:shadow-md sm:grid-cols-[11.5rem_1fr]">
                <img src={combo.servicios[0] ? imagenDe(combo.servicios[0]) : IMAGENES.degradado} alt={combo.nombre} loading="lazy" className="foto-editorial h-44 w-full object-cover sm:h-full" />
                <div className="flex flex-col p-6 sm:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <button type="button" onClick={() => setDetalle({ combo })} className="text-left font-display text-[1.85rem] leading-tight hover:text-acento">
                      {combo.nombre}
                    </button>
                    <span className="shrink-0 rounded-full bg-realce px-3 py-1 text-sm font-semibold text-realce-texto">-{combo.porcentajeDescuento}%</span>
                  </div>
                  <ul className="mt-4 flex-1 space-y-2 text-base">
                    {combo.servicios.map((servicio) => (
                      <li key={servicio.id} className="flex items-center gap-2.5">
                        <Check className="size-4 shrink-0 text-acento" strokeWidth={2} /> {servicio.nombre}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-texto/10 pt-5">
                    <div>
                      <p className="text-sm text-texto-suave">
                        Antes <span className="line-through">{moneda(combo.precioOriginal)}</span>
                      </p>
                      <p className="font-cifra text-[1.75rem] leading-tight">{moneda(combo.precioFinal)}</p>
                    </div>
                    <Link
                      to={`/reservar?combo=${combo.id}`}
                      className="flex h-11 items-center rounded-xl bg-realce px-5 text-[0.9375rem] font-semibold text-realce-texto transition hover:brightness-95"
                    >
                      Reservar combo
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="border-y border-texto/10 bg-superficie py-20">
        <div className="contenedor">
          <EncabezadoSeccion titulo="Reservar es así de simple" />
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
            {PASOS.map((paso, indice) => (
              <li key={paso.titulo}>
                <span className="font-display text-5xl leading-none text-acento" aria-hidden>
                  {indice + 1}
                </span>
                <h3 className="mt-4 text-xl font-semibold">{paso.titulo}</h3>
                <p className="mt-2 text-base leading-relaxed text-texto-suave">{paso.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {Boolean(barberos?.length) && (
        <section className="contenedor py-20">
          <EncabezadoSeccion titulo="El equipo" descripcion="Barberos con oficio en las dos sucursales." />
          <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
            {barberos?.map((barbero) => (
              <li key={barbero.id} className="group">
                <Avatar nombre={barbero.nombreCompleto} foto={barbero.fotoUrl} className="aspect-square size-auto w-full rounded-2xl font-display text-4xl shadow-sm ring-1 ring-borde transition group-hover:shadow-md" />
                <p className="mt-4 text-base font-semibold leading-snug">{barbero.nombreCompleto}</p>
                <p className="mt-0.5 text-sm text-texto-suave">{sucursales?.find((s) => s.id === barbero.sucursalId)?.nombre}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="overflow-x-clip bg-superficie py-20">
        <div className="contenedor grid gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <EncabezadoSeccion titulo="Visítanos" />
            <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {sucursales?.map((sucursal) => (
                <div key={sucursal.id}>
                  <h3 className="flex items-center gap-2 text-xl font-semibold">
                    <MapPin className="size-5 text-acento" strokeWidth={1.75} /> {sucursal.nombre}
                  </h3>
                  <p className="mt-2 text-base text-texto-suave">{sucursal.direccion}</p>
                  {sucursal.telefono && (
                    <a href={`tel:${sucursal.telefono}`} className="mt-1 flex items-center gap-2 text-base text-texto-suave hover:text-texto">
                      <Phone className="size-4" strokeWidth={1.75} /> {sucursal.telefono}
                    </a>
                  )}
                  <dl className="mt-4 text-[0.9375rem]">
                    {ORDEN_SEMANA.map((dia) => sucursal.horarios.find((horario) => horario.diaSemana === dia))
                      .filter((horario) => horario !== undefined)
                      .map((horario) => (
                        <div key={horario.diaSemana} className="flex justify-between gap-6 border-b border-texto/10 py-1.5">
                          <dt className="text-texto-suave">{DIAS_SEMANA[horario.diaSemana]}</dt>
                          <dd className="font-cifra">
                            {horario.horaApertura.slice(0, 5)} a {horario.horaCierre.slice(0, 5)}
                          </dd>
                        </div>
                      ))}
                  </dl>
                </div>
              ))}
            </div>
          </div>
          <div className="relative pb-14 pl-12 sm:pl-24">
            <FotoEnMarco src={IMAGENES.salon} alt="Interior de la barbería con sillones clásicos" lado="derecha" claseFoto="aspect-[4/3]" />
            <img
              src={IMAGENES.poste}
              alt=""
              loading="lazy"
              className="foto-editorial absolute bottom-0 left-0 aspect-square w-36 rounded-2xl border-[6px] border-superficie object-cover shadow-xl sm:w-48"
            />
          </div>
        </div>
      </section>
      {detalle && <DialogoDetalleServicio servicio={detalle.servicio} combo={detalle.combo} alCerrar={() => setDetalle(null)} />}
    </>
  );
}
