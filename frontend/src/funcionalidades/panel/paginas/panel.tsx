import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  AlertTriangle,
  CalendarCheck,
  Check,
  HandCoins,
  Lock,
  Scissors,
  Star,
  TrendingUp,
  Unlock,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { useConsulta, useListado, useMutacion, useSucursalActiva, enviar } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import type { Caja, EventoCalendario, Pago, Panel, StockProducto } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { TarjetaMetrica } from '@/componentes/comunes/tarjeta-metrica';
import { Cargando, EstadoVacio, MensajeError } from '@/componentes/comunes/estados';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto, Entrada } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia, InsigniaEstado } from '@/componentes/ui/insignia';
import { DialogoEvento } from '@/funcionalidades/agenda/componentes/dialogo-evento';
import { dayjs, fechaHora, hora, moneda } from '@/lib/utilidades';
import { MiDia } from '../componentes/mi-dia';

function DialogoStockBajo({ sucursalId, alCerrar }: { sucursalId?: string; alCerrar: () => void }) {
  const { data, isLoading } = useListado<StockProducto>(['inventario', 'stock', 'bajo'], '/inventario/stock', {
    sucursalId,
    bajoStock: true,
    limite: 20,
  });

  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo="Productos con stock bajo"
      descripcion="Existencias iguales o por debajo del mínimo configurado."
      ancho="lg"
      pie={
        <Boton comoHijo>
          <Link to="/panel/inventario" onClick={alCerrar}>
            Ir a Inventario
          </Link>
        </Boton>
      }
    >
      {isLoading ? (
        <Cargando />
      ) : data?.datos.length === 0 ? (
        <EstadoVacio titulo="Sin alertas activas" />
      ) : (
        <div className="divide-y divide-borde rounded-xl border border-borde">
          {data?.datos.map((item) => (
            <div key={item.producto.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-semibold">{item.producto.nombre}</p>
                <p className="text-xs text-texto-suave">{item.producto.marca ?? 'Sin marca'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {item.existencias
                  .filter((e) => e.bajoStock)
                  .map((e) => (
                    <Insignia key={e.sucursalId} tono="aviso">
                      {e.sucursal}: {e.cantidad} / mín {e.stockMinimo}
                    </Insignia>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Dialogo>
  );
}

function DialogoVerificarPagoRapido({ pago, alCerrar }: { pago: Pago; alCerrar: () => void }) {
  const [observacion, setObservacion] = useState('');
  const confirmar = useMutacion(() => enviar.patch(`/pagos/${pago.id}/confirmar`, observacion ? { observacion } : {}), {
    exito: 'Pago confirmado y cita validada',
    invalidar: [['pagos'], ['agenda'], ['citas'], ['reportes'], ['cajas']],
    alTerminar: alCerrar,
  });
  const rechazar = useMutacion(() => enviar.patch(`/pagos/${pago.id}/rechazar`, { motivo: observacion || 'Pago no verificado' }), {
    exito: 'Pago rechazado',
    invalidar: [['pagos'], ['agenda'], ['citas'], ['reportes']],
    alTerminar: alCerrar,
  });

  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo="Verificar adelanto QR"
      descripcion={`Referencia ${pago.codigoReferencia}`}
      pie={
        <>
          <Boton variante="peligro" cargando={rechazar.isPending} onClick={() => rechazar.mutate(undefined)}>
            <X /> Rechazar
          </Boton>
          <Boton variante="exito" cargando={confirmar.isPending} onClick={() => confirmar.mutate(undefined)}>
            <Check /> Confirmar pago
          </Boton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-xl bg-superficie-2 p-4 text-center">
          <p className="text-xs text-texto-suave">Monto declarado</p>
          <p className="font-cifra text-3xl">{moneda(pago.monto)}</p>
          {pago.cita && (
            <p className="mt-1 text-xs text-texto-suave">
              {pago.cita.cliente?.nombreCompleto} · {fechaHora(pago.cita.inicio)}
            </p>
          )}
        </div>
        <AreaTexto placeholder="Observación (opcional)" value={observacion} maxLength={300} onChange={(e) => setObservacion(e.target.value)} />
      </div>
    </Dialogo>
  );
}

function DialogoAbrirCajaRapido({ sucursalId, alCerrar }: { sucursalId: string; alCerrar: () => void }) {
  const [montoInicial, setMontoInicial] = useState('150');
  const abrir = useMutacion(() => enviar.post('/cajas/abrir', { sucursalId, montoInicial: Number(montoInicial) }), {
    exito: 'Caja abierta correctamente',
    invalidar: [['cajas']],
    alTerminar: alCerrar,
  });

  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo="Abrir caja del día"
      ancho="sm"
      pie={
        <Boton cargando={abrir.isPending} onClick={() => abrir.mutate(undefined)}>
          <Unlock /> Abrir caja
        </Boton>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-texto-suave">Ingresa el efectivo inicial en caja para habilitar los cobros de la sucursal.</p>
        <Entrada type="number" min={0} step="0.5" value={montoInicial} onChange={(e) => setMontoInicial(e.target.value)} />
      </div>
    </Dialogo>
  );
}

function PanelGestion({ esEncargado }: { esEncargado: boolean }) {
  const sucursalId = useSucursalActiva();
  const { data, isLoading, error } = useConsulta<Panel>(['reportes', 'panel'], '/reportes/panel', { sucursalId });
  const { data: cajaActual } = useConsulta<Caja | null>(['cajas', 'actual'], '/cajas/actual', { sucursalId }, Boolean(esEncargado && sucursalId));
  const { data: pagosPendientes } = useListado<Pago>(
    ['pagos', 'panel-pendientes'],
    '/pagos',
    { estado: 'PENDIENTE', tipo: 'ADELANTO', sucursalId, limite: 5 },
    esEncargado,
  );

  const [verStockBajo, setVerStockBajo] = useState(false);
  const [pagoRevisar, setPagoRevisar] = useState<Pago | null>(null);
  const [abrirCaja, setAbrirCaja] = useState(false);
  const [eventoCita, setEventoCita] = useState<EventoCalendario | null>(null);

  if (isLoading) {
    return <Cargando />;
  }
  if (error || !data) {
    return <MensajeError error={error} />;
  }

  const serie = Array.from({ length: 7 }, (_, indice) => {
    const dia = dayjs().subtract(6 - indice, 'day').format('YYYY-MM-DD');
    return { dia: dayjs(dia).format('ddd D'), total: Number(data.ingresosUltimos7Dias.find((fila) => fila.dia === dia)?.total ?? 0) };
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaMetrica titulo="Ingresos de hoy" valor={moneda(data.ingresosHoy)} icono={Wallet} detalle={`Mes: ${moneda(data.ingresosMes)}`} />
        <TarjetaMetrica titulo="Citas de hoy" valor={data.citasHoy} icono={CalendarCheck} tono="exito" detalle={`${data.atencionesHoy} atenciones registradas`} />
        <TarjetaMetrica titulo="Pagos QR por confirmar" valor={data.pagosPendientes} icono={HandCoins} tono={data.pagosPendientes ? 'aviso' : 'exito'} />
        <TarjetaMetrica
          titulo="Valoración del mes"
          valor={data.valoracionPromedioMes ? data.valoracionPromedioMes.toFixed(1) : '—'}
          icono={Star}
          detalle={`${data.clientesNuevosMes} clientes nuevos`}
        />
      </div>

      {data.productosStockBajo > 0 && (
        <button
          type="button"
          onClick={() => setVerStockBajo(true)}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-aviso/35 bg-aviso/10 px-5 py-3.5 text-left text-sm font-semibold text-aviso transition hover:bg-aviso/15"
        >
          <span className="flex items-center gap-2.5">
            <AlertTriangle className="size-4 shrink-0" /> {data.productosStockBajo} productos con stock bajo.
          </span>
          <span className="text-xs underline">Ver detalle en modal</span>
        </button>
      )}

      {esEncargado && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Tarjeta>
            <EncabezadoTarjeta className="flex-row items-center justify-between">
              <TituloTarjeta className="flex items-center gap-2">
                {cajaActual ? <Unlock className="size-4 text-exito" /> : <Lock className="size-4 text-aviso" />}
                Estado de caja hoy
              </TituloTarjeta>
              <Insignia tono={cajaActual ? 'exito' : 'aviso'}>{cajaActual ? 'Abierta' : 'Cerrada'}</Insignia>
            </EncabezadoTarjeta>
            <ContenidoTarjeta>
              {cajaActual ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-texto-suave">Efectivo esperado</p>
                    <p className="font-cifra text-2xl">{moneda(cajaActual.resumen?.montoEsperadoEfectivo ?? cajaActual.montoInicial)}</p>
                    <p className="mt-0.5 text-xs text-texto-suave">
                      QR hoy: {moneda(cajaActual.resumen?.ingresosQr ?? 0)} · Inicial: {moneda(cajaActual.montoInicial)}
                    </p>
                  </div>
                  <Boton comoHijo tamano="sm" variante="contorno">
                    <Link to="/panel/caja">Ir a Caja</Link>
                  </Boton>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-texto-suave">Aún no se abrió caja en esta sucursal hoy.</p>
                  {sucursalId && (
                    <Boton tamano="sm" onClick={() => setAbrirCaja(true)}>
                      <Unlock /> Abrir caja
                    </Boton>
                  )}
                </div>
              )}
            </ContenidoTarjeta>
          </Tarjeta>

          <Tarjeta>
            <EncabezadoTarjeta className="flex-row items-center justify-between">
              <TituloTarjeta className="flex items-center gap-2">
                <HandCoins className="size-4 text-acento" /> Pagos QR por verificar
              </TituloTarjeta>
              <Link to="/panel/pagos" className="text-xs font-semibold text-acento hover:underline">
                Ver todos
              </Link>
            </EncabezadoTarjeta>
            <ContenidoTarjeta>
              {!pagosPendientes?.datos.length ? (
                <p className="text-sm text-texto-suave">No hay adelantos QR pendientes en esta sucursal.</p>
              ) : (
                <ul className="divide-y divide-borde">
                  {pagosPendientes.datos.map((pago) => (
                    <li key={pago.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{pago.cita?.cliente?.nombreCompleto ?? pago.codigoReferencia}</p>
                        <p className="font-mono text-xs text-texto-suave">
                          {pago.codigoReferencia} · {moneda(pago.monto)}
                        </p>
                      </div>
                      <Boton tamano="sm" onClick={() => setPagoRevisar(pago)}>
                        Verificar
                      </Boton>
                    </li>
                  ))}
                </ul>
              )}
            </ContenidoTarjeta>
          </Tarjeta>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Tarjeta>
          <EncabezadoTarjeta>
            <TituloTarjeta className="flex items-center gap-2">
              <TrendingUp className="size-5 text-acento" /> Ingresos de los últimos 7 días
            </TituloTarjeta>
          </EncabezadoTarjeta>
          <ContenidoTarjeta className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={serie} margin={{ left: 0, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="degradadoIngresos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--grafico-2)" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="var(--grafico-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--borde)" vertical={false} />
                <XAxis dataKey="dia" stroke="var(--texto-suave)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--texto-suave)" fontSize={12} tickLine={false} axisLine={false} width={48} />
                <Tooltip
                  formatter={(valor) => moneda(Number(valor))}
                  contentStyle={{ background: 'var(--superficie)', border: '1px solid var(--borde)', borderRadius: 12 }}
                />
                <Area type="monotone" dataKey="total" name="Ingresos" stroke="var(--grafico-2)" strokeWidth={2} fill="url(#degradadoIngresos)" />
              </AreaChart>
            </ResponsiveContainer>
          </ContenidoTarjeta>
        </Tarjeta>
        <Tarjeta>
          <EncabezadoTarjeta>
            <TituloTarjeta>Próximas citas de hoy</TituloTarjeta>
          </EncabezadoTarjeta>
          <ContenidoTarjeta>
            {data.proximasCitas.length === 0 ? (
              <EstadoVacio titulo="No hay más citas hoy" />
            ) : (
              <ul className="flex flex-col divide-y divide-borde">
                {data.proximasCitas.map((cita) => (
                  <li key={cita.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setEventoCita({
                          id: cita.id,
                          tipo: 'CITA',
                          titulo: cita.cliente,
                          inicio: cita.inicio,
                          fin: cita.inicio,
                          estado: cita.estado,
                          barberoId: null,
                          sucursalId: sucursalId ?? '',
                          detalle: {},
                        })
                      }
                      className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition hover:bg-superficie-2/40"
                    >
                      <div className="flex items-center gap-3">
                        <span className="rounded-xl bg-superficie-2 px-2.5 py-1 font-mono text-sm font-bold">{hora(cita.inicio)}</span>
                        <div>
                          <p className="text-sm font-semibold">{cita.cliente}</p>
                          <p className="text-xs text-texto-suave">{cita.barbero}</p>
                        </div>
                      </div>
                      <InsigniaEstado estado={cita.estado} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </ContenidoTarjeta>
        </Tarjeta>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { a: '/panel/atenciones', texto: 'Registrar atención', icono: Scissors },
          { a: '/panel/pagos', texto: 'Confirmar pagos QR', icono: HandCoins },
          { a: '/panel/clientes', texto: 'Nuevo cliente', icono: UserPlus },
        ].map((acceso) => (
          <Link
            key={acceso.a}
            to={acceso.a}
            className="flex items-center gap-3 rounded-2xl border border-borde bg-superficie p-4 font-semibold shadow-sm transition hover:-translate-y-0.5 hover:border-acento/50 hover:text-acento hover:shadow-md"
          >
            <span className="rounded-xl bg-realce/12 p-2.5 text-acento">
              <acceso.icono className="size-5" />
            </span>
            {acceso.texto}
          </Link>
        ))}
      </div>

      {verStockBajo && <DialogoStockBajo sucursalId={sucursalId} alCerrar={() => setVerStockBajo(false)} />}
      {pagoRevisar && <DialogoVerificarPagoRapido pago={pagoRevisar} alCerrar={() => setPagoRevisar(null)} />}
      {abrirCaja && sucursalId && <DialogoAbrirCajaRapido sucursalId={sucursalId} alCerrar={() => setAbrirCaja(false)} />}
      {eventoCita && <DialogoEvento evento={eventoCita} alCerrar={() => setEventoCita(null)} />}
    </div>
  );
}

export default function PaginaPanel() {
  const usuario = useSesion((estado) => estado.usuario);
  const saludo = dayjs().hour() < 12 ? 'Buenos días' : dayjs().hour() < 19 ? 'Buenas tardes' : 'Buenas noches';
  return (
    <>
      <EncabezadoPagina
        titulo={`${saludo}, ${usuario?.nombreCompleto.split(' ')[0]}`}
        descripcion={dayjs().format('dddd D [de] MMMM [de] YYYY')}
      />
      {usuario?.rol === 'BARBERO' ? <MiDia /> : <PanelGestion esEncargado={usuario?.rol === 'ENCARGADO'} />}
    </>
  );
}
