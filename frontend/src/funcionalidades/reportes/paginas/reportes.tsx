import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Eye, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { useConsulta, useSucursalActiva } from '@/api/consultas';
import { http, limpiarParametros, mensajeError } from '@/api/cliente-http';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta } from '@/componentes/ui/tarjeta';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { cn, dayjs, DIAS_SEMANA, descargarArchivo, moneda } from '@/lib/utilidades';

type Fila = Record<string, string | number | null>;

const PALETA = ['var(--grafico-1)', 'var(--grafico-2)', 'var(--grafico-3)', 'var(--grafico-4)', 'var(--grafico-5)', 'var(--grafico-6)'];
const ESTILO_TOOLTIP = { background: 'var(--superficie)', border: '1px solid var(--borde)', borderRadius: 2 };

interface Ingresos {
  periodos: Fila[];
  porSucursal: Fila[];
  totalGeneral: number;
}

interface Ocupacion {
  horasPico: { diaSemana: number; hora: number; cantidad: number }[];
  estadosCitas: { estado: string; cantidad: number }[];
  minutosOcupados: number;
  minutosDisponibles: number;
  porcentajeOcupacion: number;
}

function TarjetaGrafico({
  titulo,
  reporte,
  filtro,
  alPrevisualizarPdf,
  children,
}: {
  titulo: string;
  reporte: string;
  filtro: Record<string, unknown>;
  alPrevisualizarPdf: (reporte: string, titulo: string) => void;
  children: React.ReactNode;
}) {
  const exportar = async () => {
    const { data } = await http.get<string>(`/reportes/${reporte}`, { params: limpiarParametros({ ...filtro, formato: 'csv' }), responseType: 'text' });
    descargarArchivo('\ufeff' + data, `${reporte}-${filtro.desde}-${filtro.hasta}.csv`, 'text/csv;charset=utf-8');
  };
  return (
    <Tarjeta>
      <EncabezadoTarjeta className="flex-row items-center justify-between gap-2">
        <TituloTarjeta>{titulo}</TituloTarjeta>
        <div className="flex items-center gap-1">
          <Boton variante="fantasma" tamano="sm" onClick={() => alPrevisualizarPdf(reporte, titulo)}>
            <FileText /> PDF
          </Boton>
          <Boton variante="fantasma" tamano="sm" onClick={exportar}>
            <Download /> CSV
          </Boton>
        </div>
      </EncabezadoTarjeta>
      <ContenidoTarjeta>{children}</ContenidoTarjeta>
    </Tarjeta>
  );
}

function MapaCalor({ datos }: { datos: Ocupacion['horasPico'] }) {
  const horas = Array.from({ length: 14 }, (_, indice) => 8 + indice);
  const maximo = Math.max(1, ...datos.map((dato) => dato.cantidad));
  return (
    <div className="overflow-x-auto">
      <table className="text-xs">
        <thead>
          <tr>
            <th />
            {horas.map((hora) => (
              <th key={hora} className="px-1 font-normal text-texto-suave">
                {hora}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[1, 2, 3, 4, 5, 6, 0].map((dia) => (
            <tr key={dia}>
              <td className="pr-2 text-texto-suave">{DIAS_SEMANA[dia].slice(0, 3)}</td>
              {horas.map((hora) => {
                const cantidad = datos.find((dato) => dato.diaSemana === dia && dato.hora === hora)?.cantidad ?? 0;
                return (
                  <td key={hora} className="p-0.5">
                    <div
                      title={`${cantidad} atenciones`}
                      className="size-7 rounded"
                      style={{ background: cantidad ? `rgba(212, 162, 76, ${0.15 + (cantidad / maximo) * 0.85})` : 'var(--superficie-2)' }}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PaginaReportes() {
  const sucursalId = useSucursalActiva();
  const [filtro, setFiltro] = useState({
    desde: dayjs().startOf('month').format('YYYY-MM-DD'),
    hasta: dayjs().format('YYYY-MM-DD'),
    agrupacion: 'SEMANA',
  });
  const [pdfPreview, setPdfPreview] = useState<{ url: string; nombre: string; titulo: string } | null>(null);
  const [cargandoPdf, setCargandoPdf] = useState(false);

  useEffect(() => {
    return () => {
      if (pdfPreview?.url) {
        URL.revokeObjectURL(pdfPreview.url);
      }
    };
  }, [pdfPreview]);

  const parametros = { ...filtro, sucursalId };
  const ingresos = useConsulta<Ingresos>(['reportes', 'ingresos'], '/reportes/ingresos', parametros);
  const productividad = useConsulta<Fila[]>(['reportes', 'productividad'], '/reportes/productividad-barberos', parametros);
  const servicios = useConsulta<Fila[]>(['reportes', 'servicios'], '/reportes/servicios-populares', parametros);
  const ocupacion = useConsulta<Ocupacion>(['reportes', 'ocupacion'], '/reportes/ocupacion', parametros);
  const clientes = useConsulta<Fila[]>(['reportes', 'clientes'], '/reportes/clientes-nuevos-recurrentes', parametros);
  const inventario = useConsulta<Fila[]>(['reportes', 'inventario'], '/reportes/movimiento-inventario', parametros);

  const abrirPdf = async (reporte: string, titulo: string) => {
    setCargandoPdf(true);
    try {
      const ruta = reporte === 'ejecutivo' ? '/reportes/ejecutivo' : `/reportes/${reporte}`;
      const { data } = await http.get<Blob>(ruta, {
        params: limpiarParametros({ ...parametros, formato: 'pdf' }),
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      setPdfPreview({ url, nombre: `${reporte}-${filtro.desde}-${filtro.hasta}.pdf`, titulo });
    } catch (excepcion) {
      toast.error(mensajeError(excepcion));
    } finally {
      setCargandoPdf(false);
    }
  };

  const rapido = (tipo: 'semana' | 'mes' | 'mesAnterior') => {
    const inicio = tipo === 'semana' ? dayjs().subtract(6, 'day') : tipo === 'mes' ? dayjs().startOf('month') : dayjs().subtract(1, 'month').startOf('month');
    const fin = tipo === 'mesAnterior' ? dayjs().subtract(1, 'month').endOf('month') : dayjs();
    setFiltro({ ...filtro, desde: inicio.format('YYYY-MM-DD'), hasta: fin.format('YYYY-MM-DD'), agrupacion: tipo === 'semana' ? 'DIA' : 'SEMANA' });
  };

  return (
    <>
      <EncabezadoPagina
        titulo="Reportes"
        descripcion="Indicadores semanales, mensuales y exportación en PDF / CSV."
        acciones={
          <div className="flex flex-wrap gap-2">
            <Boton variante="contorno" tamano="sm" onClick={() => rapido('semana')}>
              7 días
            </Boton>
            <Boton variante="contorno" tamano="sm" onClick={() => rapido('mes')}>
              Este mes
            </Boton>
            <Boton variante="contorno" tamano="sm" onClick={() => rapido('mesAnterior')}>
              Mes anterior
            </Boton>
            <Boton tamano="sm" cargando={cargandoPdf} onClick={() => void abrirPdf('ejecutivo', 'Informe Ejecutivo Consolidado')}>
              <Eye /> Reporte Ejecutivo PDF
            </Boton>
          </div>
        }
      />
      <div className="mb-6 flex flex-wrap gap-2">
        <Entrada type="date" className="w-40" value={filtro.desde} onChange={(evento) => setFiltro({ ...filtro, desde: evento.target.value })} />
        <Entrada type="date" className="w-40" value={filtro.hasta} onChange={(evento) => setFiltro({ ...filtro, hasta: evento.target.value })} />
        <Selector className="w-40" value={filtro.agrupacion} onChange={(evento) => setFiltro({ ...filtro, agrupacion: evento.target.value })}>
          <option value="DIA">Por día</option>
          <option value="SEMANA">Por semana</option>
          <option value="MES">Por mes</option>
        </Selector>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <TarjetaGrafico titulo={`Ingresos · ${moneda(ingresos.data?.totalGeneral)}`} reporte="ingresos" filtro={parametros} alPrevisualizarPdf={abrirPdf}>
          {ingresos.isLoading ? (
            <Cargando />
          ) : ingresos.data?.periodos.length ? (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={ingresos.data.periodos}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--borde)" vertical={false} />
                  <XAxis dataKey="periodo" tickFormatter={(valor) => dayjs(valor).format('DD/MM')} stroke="var(--texto-suave)" fontSize={12} />
                  <YAxis stroke="var(--texto-suave)" fontSize={12} width={50} />
                  <Tooltip formatter={(valor) => moneda(Number(valor))} contentStyle={ESTILO_TOOLTIP} />
                  <Legend />
                  <Bar dataKey="servicios" name="Servicios" stackId="a" fill={PALETA[0]} />
                  <Bar dataKey="adelantos" name="Adelantos" stackId="a" fill={PALETA[1]} />
                  <Bar dataKey="productos" name="Productos" stackId="a" fill={PALETA[3]} radius={[1, 1, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EstadoVacio titulo="Sin ingresos en el periodo" />
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            {ingresos.data?.porSucursal.map((fila) => (
              <div key={String(fila.sucursalId)} className="rounded-lg bg-superficie-2 px-3 py-2 text-sm">
                <span className="text-texto-suave">{fila.sucursal}: </span>
                <b>{moneda(Number(fila.total))}</b>
              </div>
            ))}
          </div>
        </TarjetaGrafico>

        <TarjetaGrafico titulo="Servicios más solicitados" reporte="servicios-populares" filtro={parametros} alPrevisualizarPdf={abrirPdf}>
          {servicios.data?.length ? (
            <div className="h-80">
              <ResponsiveContainer>
                <BarChart data={servicios.data.slice(0, 8)} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--borde)" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} stroke="var(--texto-suave)" fontSize={12} />
                  <YAxis type="category" dataKey="servicio" stroke="var(--texto-suave)" fontSize={11} width={120} />
                  <Tooltip contentStyle={ESTILO_TOOLTIP} />
                  <Bar dataKey="cantidad" name="Veces" fill={PALETA[0]} radius={[0, 1, 1, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EstadoVacio titulo="Sin atenciones en el periodo" />
          )}
        </TarjetaGrafico>

        <TarjetaGrafico titulo="Productividad por barbero" reporte="productividad-barberos" filtro={parametros} alPrevisualizarPdf={abrirPdf}>
          <Tabla>
            <thead>
              <tr>
                <Th>Barbero</Th>
                <Th>Atenciones</Th>
                <Th>Servicios</Th>
                <Th>Productos</Th>
                <Th>Comisiones</Th>
                <Th>★</Th>
              </tr>
            </thead>
            <tbody>
              {productividad.data?.map((fila) => (
                <Fila key={String(fila.barberoId)}>
                  <Td>
                    <p className="font-semibold">{fila.barbero}</p>
                    <p className="text-xs text-texto-suave">{fila.sucursal}</p>
                  </Td>
                  <Td>{fila.atenciones}</Td>
                  <Td>{moneda(Number(fila.ingresosServicios))}</Td>
                  <Td>{moneda(Number(fila.ventasProductos))}</Td>
                  <Td className="font-semibold text-primario">{moneda(Number(fila.comisiones))}</Td>
                  <Td>{Number(fila.valoracionPromedio) ? Number(fila.valoracionPromedio).toFixed(1) : '—'}</Td>
                </Fila>
              ))}
            </tbody>
          </Tabla>
        </TarjetaGrafico>

        <TarjetaGrafico titulo={`Ocupación de agenda · ${ocupacion.data?.porcentajeOcupacion ?? 0}%`} reporte="ocupacion" filtro={parametros} alPrevisualizarPdf={abrirPdf}>
          <div className="flex flex-col gap-5">
            <div className="h-2 overflow-hidden rounded-full bg-superficie-2">
              <div className="h-full bg-primario" style={{ width: `${Math.min(100, ocupacion.data?.porcentajeOcupacion ?? 0)}%` }} />
            </div>
            <p className="text-xs text-texto-suave">Horas pico (atenciones y citas por día y hora)</p>
            <MapaCalor datos={ocupacion.data?.horasPico ?? []} />
            <div className="flex flex-wrap gap-2">
              {ocupacion.data?.estadosCitas.map((estado) => (
                <span key={estado.estado} className="rounded-lg bg-superficie-2 px-3 py-1 text-xs">
                  {estado.estado.replace(/_/g, ' ').toLowerCase()}: <b>{estado.cantidad}</b>
                </span>
              ))}
            </div>
          </div>
        </TarjetaGrafico>

        <TarjetaGrafico titulo="Clientes nuevos vs. recurrentes" reporte="clientes-nuevos-recurrentes" filtro={parametros} alPrevisualizarPdf={abrirPdf}>
          {clientes.data?.length ? (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="h-64">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={[
                        { nombre: 'Nuevos', valor: clientes.data.reduce((suma, fila) => suma + Number(fila.nuevos), 0) },
                        { nombre: 'Recurrentes', valor: clientes.data.reduce((suma, fila) => suma + Number(fila.recurrentes), 0) },
                        { nombre: 'Sin registro', valor: clientes.data.reduce((suma, fila) => suma + Number(fila.sinRegistro), 0) },
                      ]}
                      dataKey="valor"
                      nameKey="nombre"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {[0, 1, 2].map((indice) => (
                        <Cell key={indice} fill={PALETA[indice === 2 ? 3 : indice]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={ESTILO_TOOLTIP} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="flex flex-col gap-1 text-sm">
                {clientes.data.map((fila) => (
                  <li key={String(fila.periodo)} className="flex justify-between border-b border-borde/50 py-1">
                    <span className="text-texto-suave">{dayjs(String(fila.periodo)).format('DD/MM')}</span>
                    <span>
                      <b className="text-primario">{fila.nuevos}</b> nuevos · <b className="text-exito">{fila.recurrentes}</b> recurrentes
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <EstadoVacio titulo="Sin datos de clientes" />
          )}
        </TarjetaGrafico>

        <TarjetaGrafico titulo="Movimiento de inventario" reporte="movimiento-inventario" filtro={parametros} alPrevisualizarPdf={abrirPdf}>
          <Tabla>
            <thead>
              <tr>
                <Th>Producto</Th>
                <Th>Sucursal</Th>
                <Th>Entradas</Th>
                <Th>Salidas</Th>
                <Th>Stock</Th>
              </tr>
            </thead>
            <tbody>
              {inventario.data?.map((fila, indice) => (
                <Fila key={indice}>
                  <Td className="font-semibold">{fila.producto}</Td>
                  <Td>{fila.sucursal}</Td>
                  <Td className="text-exito">+{fila.entradas}</Td>
                  <Td className="text-peligro">-{fila.salidas}</Td>
                  <Td className={cn(Number(fila.stockActual) <= Number(fila.stockMinimo) && 'font-bold text-peligro')}>{fila.stockActual}</Td>
                </Fila>
              ))}
            </tbody>
          </Tabla>
          {inventario.data?.length === 0 && <EstadoVacio titulo="Sin movimientos" />}
        </TarjetaGrafico>
      </div>
      <Dialogo
        abierto={Boolean(pdfPreview)}
        alCambiar={(abierto) => !abierto && setPdfPreview(null)}
        titulo={pdfPreview?.titulo ?? 'Vista previa PDF'}
        descripcion={`${filtro.desde} al ${filtro.hasta}`}
        ancho="xl"
        pie={
          pdfPreview && (
            <Boton comoHijo>
              <a href={pdfPreview.url} download={pdfPreview.nombre}>
                <Download /> Descargar PDF
              </a>
            </Boton>
          )
        }
      >
        {pdfPreview && (
          <iframe
            src={pdfPreview.url}
            title={pdfPreview.titulo}
            className="h-[70vh] w-full rounded-xl border border-borde bg-white"
          />
        )}
      </Dialogo>
    </>
  );
}
