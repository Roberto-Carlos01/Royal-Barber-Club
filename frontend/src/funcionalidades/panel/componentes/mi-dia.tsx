import { useState } from 'react';
import { Coins, LogIn, LogOut, Scissors, Wallet } from 'lucide-react';
import { useConsulta, useListado, useMutacion, enviar } from '@/api/consultas';
import type { Asistencia, Atencion, Comision, EventoCalendario, Paginado } from '@/tipos/contratos';
import { useSesion } from '@/almacen/sesion.almacen';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { TarjetaMetrica } from '@/componentes/comunes/tarjeta-metrica';
import { EstadoVacio } from '@/componentes/comunes/estados';
import { DialogoEvento } from '@/funcionalidades/agenda/componentes/dialogo-evento';
import { DialogoCobro } from '@/funcionalidades/atenciones/componentes/dialogo-cobro';
import { DialogoNuevaAtencion } from '@/funcionalidades/atenciones/componentes/dialogo-nueva-atencion';
import { dayjs, hora, hoyIso, moneda } from '@/lib/utilidades';

export function MiDia() {
  const usuario = useSesion((estado) => estado.usuario);
  const hoy = hoyIso();
  const inicioMes = dayjs().startOf('month').format('YYYY-MM-DD');
  const { data: asistencia } = useConsulta<Asistencia | null>(['asistencia', 'hoy'], '/asistencias/hoy');
  const { data: eventos } = useConsulta<EventoCalendario[]>(['agenda', 'mi-dia'], '/agenda/calendario', { desde: hoy, hasta: hoy });
  const { data: comisiones } = useConsulta<Paginado<Comision> & { totalComisiones: number; totalGenerado: number }>(
    ['comisiones', 'mias', 'mes'],
    '/comisiones/mias',
    { desde: inicioMes, hasta: hoy, limite: 1 },
  );
  const { data: enCurso } = useListado<Atencion>(['atenciones', 'en-curso'], '/atenciones/mias', { estado: 'EN_CURSO', limite: 10 });

  const [eventoCita, setEventoCita] = useState<EventoCalendario | null>(null);
  const [atencionCobrar, setAtencionCobrar] = useState<Atencion | null>(null);
  const [nuevaAtencion, setNuevaAtencion] = useState(false);

  const ingreso = useMutacion(() => enviar.post('/asistencias/ingreso'), { exito: 'Ingreso registrado', invalidar: [['asistencia']] });
  const salida = useMutacion(() => enviar.post('/asistencias/salida'), { exito: 'Salida registrada', invalidar: [['asistencia']] });
  const citas = eventos?.filter((evento) => evento.tipo === 'CITA') ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Tarjeta className="p-5">
          <p className="rotulo text-texto-suave">Asistencia de hoy</p>
          <p className="mt-2 font-cifra text-2xl">
            {asistencia ? `${hora(asistencia.horaIngreso)}${asistencia.horaSalida ? ` – ${hora(asistencia.horaSalida)}` : ''}` : 'Sin marcar'}
          </p>
          <div className="mt-3 flex gap-2">
            <Boton tamano="sm" variante="exito" disabled={Boolean(asistencia)} cargando={ingreso.isPending} onClick={() => ingreso.mutate(undefined)}>
              <LogIn /> Ingreso
            </Boton>
            <Boton
              tamano="sm"
              variante="contorno"
              disabled={!asistencia || Boolean(asistencia.horaSalida)}
              cargando={salida.isPending}
              onClick={() => salida.mutate(undefined)}
            >
              <LogOut /> Salida
            </Boton>
          </div>
        </Tarjeta>
        <TarjetaMetrica titulo="Mis comisiones del mes" valor={moneda(comisiones?.totalComisiones)} icono={Coins} detalle={`Generado: ${moneda(comisiones?.totalGenerado)}`} />
        <TarjetaMetrica titulo="Citas de hoy" valor={citas.length} icono={Scissors} tono="exito" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Tarjeta>
          <EncabezadoTarjeta>
            <TituloTarjeta>Mi agenda de hoy</TituloTarjeta>
          </EncabezadoTarjeta>
          <ContenidoTarjeta>
            {citas.length === 0 ? (
              <EstadoVacio titulo="No tienes citas programadas hoy" />
            ) : (
              <ul className="divide-y divide-borde">
                {citas.map((cita) => (
                  <li key={cita.id}>
                    <button
                      type="button"
                      onClick={() => setEventoCita(cita)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-superficie-2/40"
                    >
                      <div className="flex items-center gap-3">
                        <span className="rounded-xl bg-realce/15 px-2.5 py-1 font-mono text-sm font-bold text-acento">{hora(cita.inicio)}</span>
                        <p className="text-sm font-semibold">{cita.titulo}</p>
                      </div>
                      {cita.estado && <InsigniaEstado estado={cita.estado} />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </ContenidoTarjeta>
        </Tarjeta>

        <Tarjeta>
          <EncabezadoTarjeta className="flex-row items-center justify-between">
            <TituloTarjeta>Atenciones en curso</TituloTarjeta>
            <Boton tamano="sm" onClick={() => setNuevaAtencion(true)}>
              <Scissors /> Nueva
            </Boton>
          </EncabezadoTarjeta>
          <ContenidoTarjeta>
            {enCurso?.datos.length ? (
              <ul className="divide-y divide-borde">
                {enCurso.datos.map((atencion) => (
                  <li key={atencion.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-semibold">{atencion.cliente?.nombreCompleto ?? atencion.nombreClienteLibre}</p>
                      <p className="text-xs text-texto-suave">{moneda(atencion.total)}</p>
                    </div>
                    <Boton tamano="sm" variante="contorno" onClick={() => setAtencionCobrar(atencion)}>
                      <Wallet /> Cobrar
                    </Boton>
                  </li>
                ))}
              </ul>
            ) : (
              <EstadoVacio titulo={`Sin atenciones abiertas, ${usuario?.nombreCompleto.split(' ')[0]}`} />
            )}
          </ContenidoTarjeta>
        </Tarjeta>
      </div>

      {eventoCita && <DialogoEvento evento={eventoCita} alCerrar={() => setEventoCita(null)} />}
      {atencionCobrar && <DialogoCobro atencion={atencionCobrar} abierto={Boolean(atencionCobrar)} alCambiar={(a) => !a && setAtencionCobrar(null)} />}
      <DialogoNuevaAtencion abierto={nuevaAtencion} alCambiar={setNuevaAtencion} sucursalId={usuario?.sucursalId ?? undefined} />
    </div>
  );
}
