import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Radio } from 'lucide-react';
import { useConsulta, useSucursalActiva, useSucursales } from '@/api/consultas';
import { useBarberosPublicos } from '@/funcionalidades/portal/api';
import { useSesion } from '@/almacen/sesion.almacen';
import type { EventoCalendario } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { EstadoVacio } from '@/componentes/comunes/estados';
import { Avatar } from '@/componentes/comunes/avatar';
import { Boton } from '@/componentes/ui/boton';
import { Entrada } from '@/componentes/ui/entrada';
import { cn, dayjs, hora } from '@/lib/utilidades';
import { useAgendaEnVivo } from '../use-agenda-en-vivo';
import { DialogoBloqueo } from '../componentes/dialogo-bloqueo';
import { DialogoEvento } from '../componentes/dialogo-evento';

const HORA_INICIO = 8;
const HORA_FIN = 22;
const ALTO_HORA = 64;

const COLORES: Record<string, string> = {
  PENDIENTE: 'border-aviso bg-aviso/15',
  CONFIRMADA: 'border-exito bg-exito/15',
  COMPLETADA: 'border-primario bg-primario/15',
  NO_SE_PRESENTO: 'border-acento bg-acento/15',
  BLOQUEO: 'border-texto-suave bg-superficie-2',
  CAPACITACION: 'border-acento bg-acento/10',
};

export default function PaginaAgenda() {
  const usuario = useSesion((estado) => estado.usuario);
  const sucursalId = useSucursalActiva();
  const { data: sucursales } = useSucursales();
  const [fechaActual, setFechaActual] = useState(dayjs().format('YYYY-MM-DD'));
  const [bloqueoAbierto, setBloqueoAbierto] = useState(false);
  const [eventoElegido, setEventoElegido] = useState<EventoCalendario | null>(null);
  useAgendaEnVivo(sucursalId);

  const { data: barberosTodos } = useBarberosPublicos(sucursalId);
  const { data: eventos } = useConsulta<EventoCalendario[]>(['agenda', 'calendario'], '/agenda/calendario', {
    sucursalId,
    desde: fechaActual,
    hasta: fechaActual,
  });

  const barberos = useMemo(
    () => (usuario?.rol === 'BARBERO' ? (barberosTodos ?? []).filter((barbero) => barbero.id === usuario.empleadoId) : (barberosTodos ?? [])),
    [barberosTodos, usuario],
  );

  const posicion = (evento: EventoCalendario) => {
    const inicio = dayjs(evento.inicio);
    const fin = dayjs(evento.fin);
    const minutosInicio = (inicio.hour() - HORA_INICIO) * 60 + inicio.minute();
    return {
      top: Math.max(0, (minutosInicio / 60) * ALTO_HORA),
      height: Math.max(22, (fin.diff(inicio, 'minute') / 60) * ALTO_HORA - 2),
    };
  };

  const eventosDe = (barberoId: string) =>
    (eventos ?? []).filter(
      (evento) =>
        evento.barberoId === barberoId ||
        (evento.tipo === 'BLOQUEO' && !evento.barberoId) ||
        (evento.tipo === 'CAPACITACION' && (evento.detalle.asistentes as string[] | undefined)?.includes(barberos.find((b) => b.id === barberoId)?.nombreCompleto ?? '')),
    );

  const moverDia = (dias: number) => setFechaActual(dayjs(fechaActual).add(dias, 'day').format('YYYY-MM-DD'));
  const esGestion = usuario?.rol === 'ADMINISTRADOR' || usuario?.rol === 'ENCARGADO';
  const horas = Array.from({ length: HORA_FIN - HORA_INICIO }, (_, indice) => HORA_INICIO + indice);
  const esHoy = fechaActual === dayjs().format('YYYY-MM-DD');
  const lineaAhora = ((dayjs().hour() - HORA_INICIO) * 60 + dayjs().minute()) / 60 * ALTO_HORA;

  return (
    <>
      <EncabezadoPagina
        titulo="Agenda"
        descripcion={sucursales?.find((sucursal) => sucursal.id === sucursalId)?.nombre ?? 'Selecciona una sucursal en la barra superior'}
        acciones={
          <>
            <span className="flex items-center gap-1.5 rounded-full bg-exito/15 px-3 py-1.5 text-xs font-bold text-exito">
              <Radio className="size-3.5 animate-pulse" /> En vivo
            </span>
            {esGestion && sucursalId && (
              <Boton variante="contorno" onClick={() => setBloqueoAbierto(true)}>
                <Lock /> Bloquear horario
              </Boton>
            )}
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Boton variante="contorno" tamano="icono" onClick={() => moverDia(-1)} aria-label="Día anterior">
          <ChevronLeft />
        </Boton>
        <Boton variante={esHoy ? 'primario' : 'contorno'} tamano="sm" onClick={() => setFechaActual(dayjs().format('YYYY-MM-DD'))}>
          Hoy
        </Boton>
        <Boton variante="contorno" tamano="icono" onClick={() => moverDia(1)} aria-label="Día siguiente">
          <ChevronRight />
        </Boton>
        <Entrada type="date" value={fechaActual} onChange={(evento) => setFechaActual(evento.target.value)} className="w-44" />
        <p className="font-titulo text-sm">{dayjs(fechaActual).format('dddd D [de] MMMM')}</p>
      </div>
      {!sucursalId ? (
        <EstadoVacio titulo="Selecciona una sucursal" descripcion="La agenda se muestra por sucursal." />
      ) : barberos.length === 0 ? (
        <EstadoVacio titulo="No hay barberos en esta sucursal" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-borde bg-superficie">
          <div className="flex min-w-fit">
            <div className="sticky left-0 z-10 w-14 shrink-0 border-r border-borde bg-superficie">
              <div className="h-14 border-b border-borde" />
              {horas.map((valor) => (
                <div key={valor} style={{ height: ALTO_HORA }} className="border-b border-borde/50 pr-2 pt-1 text-right text-xs text-texto-suave">
                  {String(valor).padStart(2, '0')}:00
                </div>
              ))}
            </div>
            {barberos.map((barbero) => (
              <div key={barbero.id} className="min-w-44 flex-1 border-r border-borde last:border-r-0">
                <div className="flex h-14 items-center gap-2 border-b border-borde px-3">
                  <Avatar nombre={barbero.nombreCompleto} foto={barbero.fotoUrl} className="size-8" />
                  <span className="truncate text-sm font-semibold">{barbero.nombreCompleto}</span>
                </div>
                <div className="relative" style={{ height: horas.length * ALTO_HORA }}>
                  {horas.map((valor) => (
                    <div key={valor} style={{ height: ALTO_HORA }} className="border-b border-borde/50" />
                  ))}
                  {esHoy && lineaAhora > 0 && (
                    <div className="absolute left-0 right-0 z-10 h-0.5 bg-acento" style={{ top: lineaAhora }} />
                  )}
                  {eventosDe(barbero.id).map((evento) => (
                    <button
                      key={`${evento.id}-${barbero.id}`}
                      onClick={() => setEventoElegido(evento)}
                      style={posicion(evento)}
                      className={cn(
                        'absolute left-1 right-1 overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs shadow-sm transition hover:z-20 hover:shadow-lg',
                        COLORES[evento.tipo === 'CITA' ? (evento.estado ?? '') : evento.tipo] ?? 'border-borde bg-superficie-2',
                      )}
                    >
                      <p className="font-bold">
                        {hora(evento.inicio)} – {hora(evento.fin)}
                      </p>
                      <p className="line-clamp-2">{evento.titulo}</p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-3 text-xs">
        {[
          ['Pendiente de pago', 'bg-aviso'],
          ['Confirmada', 'bg-exito'],
          ['Completada', 'bg-primario'],
          ['Capacitación', 'bg-acento'],
          ['Bloqueo', 'bg-texto-suave'],
        ].map(([texto, color]) => (
          <span key={texto} className="flex items-center gap-1.5 text-texto-suave">
            <span className={cn('size-3 rounded-sm', color)} /> {texto}
          </span>
        ))}
      </div>
      {sucursalId && (
        <DialogoBloqueo abierto={bloqueoAbierto} alCambiar={setBloqueoAbierto} sucursalId={sucursalId} barberos={barberos} fecha={fechaActual} />
      )}
      {eventoElegido && <DialogoEvento evento={eventoElegido} alCerrar={() => setEventoElegido(null)} />}
    </>
  );
}
