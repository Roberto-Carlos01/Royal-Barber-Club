import { useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Clock, MapPin, Scissors, User } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { http, limpiarParametros } from '@/api/cliente-http';
import { useMutacion, enviar, useSucursales } from '@/api/consultas';
import { useCombosPublicos, useServiciosPublicos } from '@/funcionalidades/portal/api';
import { TarjetaServicio } from '@/funcionalidades/portal/componentes/tarjeta-servicio';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto, Casilla } from '@/componentes/ui/entrada';
import { Avatar } from '@/componentes/comunes/avatar';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { useSesion } from '@/almacen/sesion.almacen';
import { cn, dayjs, moneda } from '@/lib/utilidades';
import type { Cita, RespuestaDisponibilidad } from '@/tipos/contratos';

const PASOS = ['Sucursal', 'Servicios', 'Fecha y hora', 'Confirmar'];
const CUALQUIERA = 'cualquiera';

interface PropiedadesAsistente {
  clienteId?: string;
  modoPersonal?: boolean;
  sucursalInicial?: string;
  alCompletar: (cita: Cita) => void;
}

export function AsistenteReserva({ clienteId, modoPersonal = false, sucursalInicial, alCompletar }: PropiedadesAsistente) {
  const usuario = useSesion((estado) => estado.usuario);
  const ubicacion = useLocation();
  const [parametros] = useSearchParams();
  const { data: sucursales } = useSucursales();
  const { data: servicios } = useServiciosPublicos();
  const { data: combos } = useCombosPublicos();
  const [paso, setPaso] = useState(sucursalInicial ? 1 : 0);
  const [sucursalId, setSucursalId] = useState(sucursalInicial ?? '');
  const [serviciosIds, setServiciosIds] = useState<string[]>(() => parametros.getAll('servicio'));
  const [combosIds, setCombosIds] = useState<string[]>(() => parametros.getAll('combo'));
  const [fechaElegida, setFechaElegida] = useState(dayjs().format('YYYY-MM-DD'));
  const [barberoId, setBarberoId] = useState(CUALQUIERA);
  const [horaElegida, setHoraElegida] = useState('');
  const [detalles, setDetalles] = useState('');
  const [sinAdelanto, setSinAdelanto] = useState(false);

  const alternar = (lista: string[], cambiar: (valor: string[]) => void, id: string) =>
    cambiar(lista.includes(id) ? lista.filter((actual) => actual !== id) : [...lista, id]);

  const resumen = useMemo(() => {
    const elegidosServicios = servicios?.datos.filter((servicio) => serviciosIds.includes(servicio.id)) ?? [];
    const elegidosCombos = combos?.datos.filter((combo) => combosIds.includes(combo.id)) ?? [];
    return {
      nombres: [...elegidosServicios.map((s) => s.nombre), ...elegidosCombos.map((c) => c.nombre)],
      total: elegidosServicios.reduce((s, x) => s + x.precio, 0) + elegidosCombos.reduce((s, x) => s + x.precioFinal, 0),
      duracion: elegidosServicios.reduce((s, x) => s + x.duracionMinutos, 0) + elegidosCombos.reduce((s, x) => s + x.duracionTotal, 0),
    };
  }, [servicios, combos, serviciosIds, combosIds]);

  const disponibilidad = useQuery({
    queryKey: ['disponibilidad', sucursalId, fechaElegida, serviciosIds, combosIds],
    queryFn: async () =>
      (
        await http.get<RespuestaDisponibilidad>('/agenda/disponibilidad', {
          params: limpiarParametros({ sucursalId, fecha: fechaElegida, serviciosIds: serviciosIds.join(','), combosIds: combosIds.join(',') }),
        })
      ).data,
    enabled: paso === 2 && Boolean(sucursalId) && resumen.nombres.length > 0,
  });

  const horariosVisibles = useMemo(() => {
    const barberos = disponibilidad.data?.barberos ?? [];
    if (barberoId === CUALQUIERA) {
      return [...new Set(barberos.flatMap((barbero) => barbero.horarios))].sort();
    }
    return barberos.find((barbero) => barbero.barberoId === barberoId)?.horarios ?? [];
  }, [disponibilidad.data, barberoId]);

  const reservar = useMutacion(
    () =>
      enviar.post<Cita>('/citas', {
        sucursalId,
        ...(barberoId !== CUALQUIERA ? { barberoId } : {}),
        inicio: `${fechaElegida}T${horaElegida}:00-04:00`,
        serviciosIds,
        combosIds,
        ...(detalles ? { detalles } : {}),
        ...(modoPersonal ? { clienteId, sinAdelanto } : {}),
      }),
    { exito: 'Reserva registrada', invalidar: [['citas'], ['agenda'], ['pagos']], alTerminar: alCompletar },
  );

  const dias = Array.from({ length: 14 }, (_, indice) => dayjs().add(indice, 'day'));
  const puedeAvanzar = [Boolean(sucursalId), resumen.nombres.length > 0, Boolean(horaElegida), true][paso];
  const sucursal = sucursales?.find((registro) => registro.id === sucursalId);
  const barberoNombre = disponibilidad.data?.barberos.find((barbero) => barbero.barberoId === barberoId)?.nombreBarbero;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div>
        <ol className="mb-8 grid grid-cols-4 border-b border-borde">
          {PASOS.map((nombre, indice) => (
            <li
              key={nombre}
              aria-current={indice === paso ? 'step' : undefined}
              className={cn(
                '-mb-px flex flex-col gap-1 border-b-2 pb-3 transition-colors sm:flex-row sm:items-baseline sm:gap-2.5',
                indice === paso ? 'border-realce text-texto' : indice < paso ? 'border-bloque/60 text-texto' : 'border-transparent text-texto-suave',
              )}
            >
              <span className="font-display text-2xl leading-none">{indice < paso ? <Check className="inline size-5" strokeWidth={1.5} /> : `0${indice + 1}`}</span>
              <span className="rotulo text-xs">{nombre}</span>
            </li>
          ))}
        </ol>

        {paso === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {sucursales?.filter((registro) => registro.activa).map((registro) => (
              <button
                key={registro.id}
                onClick={() => {
                  setSucursalId(registro.id);
                  setHoraElegida('');
                }}
                className={cn(
                  'relative rounded-md border p-5 text-left transition duration-150',
                  sucursalId === registro.id ? 'border-bloque bg-bloque text-bloque-texto' : 'border-borde bg-superficie hover:border-texto/40',
                )}
              >
                <MapPin className={cn('size-6', sucursalId === registro.id ? 'text-realce' : 'text-texto-suave')} strokeWidth={1.5} />
                <p className="mt-3 font-titulo text-base">{registro.nombre}</p>
                <p className="text-sm opacity-75">{registro.direccion}</p>
              </button>
            ))}
          </div>
        )}

        {paso === 1 && (
          <div className="flex flex-col gap-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {servicios?.datos.map((servicio) => (
                <TarjetaServicio
                  key={servicio.id}
                  servicio={servicio}
                  seleccionado={serviciosIds.includes(servicio.id)}
                  alSeleccionar={() => alternar(serviciosIds, setServiciosIds, servicio.id)}
                />
              ))}
            </div>
            {Boolean(combos?.datos.length) && (
              <>
                <h3 className="font-titulo text-sm">Combos</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {combos?.datos.map((combo) => (
                    <TarjetaServicio
                      key={combo.id}
                      combo={combo}
                      seleccionado={combosIds.includes(combo.id)}
                      alSeleccionar={() => alternar(combosIds, setCombosIds, combo.id)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {paso === 2 && (
          <div className="flex flex-col gap-6">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {dias.map((dia) => {
                const valor = dia.format('YYYY-MM-DD');
                return (
                  <button
                    key={valor}
                    onClick={() => {
                      setFechaElegida(valor);
                      setHoraElegida('');
                    }}
                    className={cn(
                      'flex min-w-16 flex-col items-center rounded-md border px-3 py-2 transition duration-150',
                      fechaElegida === valor ? 'border-bloque bg-bloque text-bloque-texto' : 'border-borde bg-superficie hover:border-texto/40',
                    )}
                  >
                    <span className="rotulo text-xs">{dia.format('ddd')}</span>
                    <span className="font-cifra text-xl">{dia.format('D')}</span>
                    <span className="text-xs">{dia.format('MMM')}</span>
                  </button>
                );
              })}
            </div>
            {disponibilidad.isLoading ? (
              <Cargando texto="Buscando horarios disponibles…" />
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setBarberoId(CUALQUIERA);
                      setHoraElegida('');
                    }}
                    className={cn(
                      'flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition',
                      barberoId === CUALQUIERA ? 'border-bloque bg-bloque text-bloque-texto' : 'border-borde bg-superficie hover:border-texto/40',
                    )}
                  >
                    <User className="size-4" /> Cualquier barbero
                  </button>
                  {disponibilidad.data?.barberos.map((barbero) => (
                    <button
                      key={barbero.barberoId}
                      onClick={() => {
                        setBarberoId(barbero.barberoId);
                        setHoraElegida('');
                      }}
                      disabled={barbero.horarios.length === 0}
                      className={cn(
                        'flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm font-medium transition disabled:opacity-40',
                        barberoId === barbero.barberoId ? 'border-bloque bg-bloque text-bloque-texto' : 'border-borde bg-superficie hover:border-texto/40',
                      )}
                    >
                      <Avatar nombre={barbero.nombreBarbero} foto={barbero.fotoUrl} className="size-7" />
                      {barbero.nombreBarbero}
                    </button>
                  ))}
                </div>
                {horariosVisibles.length === 0 ? (
                  <EstadoVacio titulo="Sin horarios disponibles" descripcion="Prueba con otra fecha, otro barbero o menos servicios." />
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
                    {horariosVisibles.map((horario) => (
                      <button
                        key={horario}
                        onClick={() => setHoraElegida(horario)}
                        className={cn(
                          'rounded-md border py-2.5 font-cifra text-sm transition duration-150',
                          horaElegida === horario ? 'border-realce bg-realce text-realce-texto' : 'border-borde bg-superficie hover:border-texto/40',
                        )}
                      >
                        {horario}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {paso === 3 && (
          <div className="flex flex-col gap-4">
            <AreaTexto placeholder="Detalles para tu barbero (opcional)" value={detalles} maxLength={500} onChange={(evento) => setDetalles(evento.target.value)} />
            {modoPersonal && (
              <label className="flex items-center gap-2 text-sm">
                <Casilla checked={sinAdelanto} onChange={(evento) => setSinAdelanto(evento.target.checked)} />
                Confirmar sin cobrar adelanto (reserva telefónica o presencial)
              </label>
            )}
            {!usuario && (
              <div className="rounded-md border border-aviso/40 bg-aviso/10 p-4 text-sm">
                Para confirmar tu reserva necesitas una cuenta.{' '}
                <Link to="/iniciar-sesion" state={{ desde: ubicacion.pathname }} className="font-bold text-primario underline">
                  Inicia sesión
                </Link>{' '}
                o{' '}
                <Link to="/registro" className="font-bold text-primario underline">
                  regístrate
                </Link>
                .
              </div>
            )}
          </div>
        )}

        <div className="mt-8 flex justify-between gap-2">
          <Boton variante="contorno" disabled={paso === 0 || (paso === 1 && Boolean(sucursalInicial))} onClick={() => setPaso(paso - 1)}>
            <ArrowLeft /> Atrás
          </Boton>
          {paso < 3 ? (
            <Boton disabled={!puedeAvanzar} onClick={() => setPaso(paso + 1)}>
              Continuar <ArrowRight />
            </Boton>
          ) : (
            <Boton disabled={!usuario || (modoPersonal && !clienteId)} cargando={reservar.isPending} onClick={() => reservar.mutate(undefined)}>
              <Check /> Confirmar reserva
            </Boton>
          )}
        </div>
      </div>

      <aside className="relative h-fit bg-bloque p-6 text-bloque-texto lg:sticky lg:top-24">
        <p className="font-display text-2xl">Tu reserva</p>
        <p className="-mt-1 font-guion text-2xl text-realce">a tu medida</p>
        <dl className="mt-5 flex flex-col gap-3.5 text-sm">
          <div className="flex gap-2">
            <MapPin className="size-4 shrink-0 text-realce" strokeWidth={1.5} />
            <span>{sucursal?.nombre ?? 'Elige una sucursal'}</span>
          </div>
          <div className="flex gap-2">
            <Scissors className="size-4 shrink-0 text-realce" strokeWidth={1.5} />
            <span>{resumen.nombres.length ? resumen.nombres.join(', ') :'Elige servicios'}</span>
          </div>
          <div className="flex gap-2">
            <Clock className="size-4 shrink-0 text-realce" strokeWidth={1.5} />
            <span>
              {horaElegida ? `${dayjs(fechaElegida).format('dddd D [de] MMMM')} · ${horaElegida}` : 'Elige fecha y hora'}
              {resumen.duracion > 0 && <span className="block text-xs text-bloque-texto/70">{resumen.duracion} minutos aprox.</span>}
            </span>
          </div>
          <div className="flex gap-2">
            <User className="size-4 shrink-0 text-realce" strokeWidth={1.5} />
            <span>{barberoId === CUALQUIERA ? 'Cualquier barbero disponible' : barberoNombre}</span>
          </div>
        </dl>
        <div className="mt-6 border-t border-white/15 pt-4">
          <div className="flex items-end justify-between">
            <span className="rotulo text-bloque-texto/70">Total estimado</span>
            <span className="font-cifra text-3xl text-realce">{moneda(resumen.total)}</span>
          </div>
          {!modoPersonal && <p className="mt-2 text-xs text-bloque-texto/70">Se cobra un adelanto por QR para confirmar la cita.</p>}
        </div>
      </aside>
    </div>
  );
}
