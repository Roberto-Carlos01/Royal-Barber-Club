import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, CalendarCheck, HandCoins, Scissors, Star, TrendingUp, UserPlus, Wallet } from 'lucide-react';
import { useConsulta, useSucursalActiva } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import type { Panel } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { TarjetaMetrica } from '@/componentes/comunes/tarjeta-metrica';
import { Cargando, EstadoVacio, MensajeError } from '@/componentes/comunes/estados';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta } from '@/componentes/ui/tarjeta';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { dayjs, hora, moneda } from '@/lib/utilidades';
import { MiDia } from '../componentes/mi-dia';

function PanelGestion() {
  const sucursalId = useSucursalActiva();
  const { data, isLoading, error } = useConsulta<Panel>(['reportes', 'panel'], '/reportes/panel', { sucursalId });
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
        <Link to="/panel/inventario" className="flex items-center gap-3 rounded-xl border border-aviso/40 bg-aviso/10 px-4 py-3 text-sm font-semibold text-aviso">
          <AlertTriangle className="size-4" /> {data.productosStockBajo} productos con stock bajo. Revisar inventario →
        </Link>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Tarjeta>
          <EncabezadoTarjeta>
            <TituloTarjeta className="flex items-center gap-2">
              <TrendingUp className="size-5 text-primario" /> Ingresos de los últimos 7 días
            </TituloTarjeta>
          </EncabezadoTarjeta>
          <ContenidoTarjeta className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={serie} margin={{ left: 0, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="degradadoIngresos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--grafico-2)" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="var(--grafico-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--borde)" vertical={false} />
                <XAxis dataKey="dia" stroke="var(--texto-suave)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--texto-suave)" fontSize={12} tickLine={false} axisLine={false} width={48} />
                <Tooltip
                  formatter={(valor) => moneda(Number(valor))}
                  contentStyle={{ background: 'var(--superficie)', border: '1px solid var(--borde)', borderRadius: 2 }}
                />
                <Area type="monotone" dataKey="total" name="Ingresos" stroke="var(--grafico-1)" strokeWidth={1.75} fill="url(#degradadoIngresos)" />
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
                  <li key={cita.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-superficie-2 px-2 py-1 font-mono text-sm font-bold">{hora(cita.inicio)}</span>
                      <div>
                        <p className="text-sm font-semibold">{cita.cliente}</p>
                        <p className="text-xs text-texto-suave">{cita.barbero}</p>
                      </div>
                    </div>
                    <InsigniaEstado estado={cita.estado} />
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
            className="flex items-center gap-3 rounded-xl border border-borde bg-superficie p-4 font-semibold transition hover:border-primario/60 hover:text-primario"
          >
            <acceso.icono className="size-5 text-primario" /> {acceso.texto}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function PaginaPanel() {
  const usuario = useSesion((estado) => estado.usuario);
  const saludo = dayjs().hour() < 12 ? 'Buenos días' : dayjs().hour() < 19 ? 'Buenas tardes' : 'Buenas noches';
  return (
    <>
      <EncabezadoPagina titulo={`${saludo}, ${usuario?.nombreCompleto.split(' ')[0]}`} descripcion={dayjs().format('dddd D [de] MMMM [de] YYYY')} />
      {usuario?.rol === 'BARBERO' ? <MiDia /> : <PanelGestion />}
    </>
  );
}
