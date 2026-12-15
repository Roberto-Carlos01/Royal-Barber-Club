import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CloudOff, Scissors, Search, Trash2 } from 'lucide-react';
import { useListado, useSucursalActiva } from '@/api/consultas';
import type { Atencion } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta, EncabezadoTarjeta, TituloTarjeta, ContenidoTarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { Estrellas } from '@/funcionalidades/portal/paginas/historial';
import { fechaHora, moneda } from '@/lib/utilidades';
import { DialogoNuevaAtencion } from '../componentes/dialogo-nueva-atencion';
import { descartar, listarPendientes, suscribirPendientes } from '@/offline/cola-sincronizacion';
import type { OperacionPendiente } from '@/offline/base-local';

function ColaSinConexion() {
  const [operaciones, setOperaciones] = useState<OperacionPendiente[]>([]);
  useEffect(() => suscribirPendientes(() => void listarPendientes().then(setOperaciones)), []);
  if (operaciones.length === 0) {
    return null;
  }
  return (
    <Tarjeta className="mb-6 border-aviso/40">
      <EncabezadoTarjeta>
        <TituloTarjeta className="flex items-center gap-2 text-aviso">
          <CloudOff className="size-5" /> Registros pendientes de sincronizar
        </TituloTarjeta>
      </EncabezadoTarjeta>
      <ContenidoTarjeta className="flex flex-col gap-2">
        {operaciones.map((operacion) => (
          <div key={operacion.idLocal} className="flex items-center justify-between gap-3 rounded-lg bg-superficie-2 px-3 py-2 text-sm">
            <div>
              <p className="font-semibold">{operacion.descripcion}</p>
              <p className="text-xs text-texto-suave">
                {fechaHora(operacion.creadoEn)}
                {operacion.ultimoError && <span className="text-peligro"> · {operacion.ultimoError}</span>}
              </p>
            </div>
            {operacion.ultimoError && (
              <Boton variante="fantasma" tamano="icono" onClick={() => void descartar(operacion.idLocal)} aria-label="Descartar">
                <Trash2 />
              </Boton>
            )}
          </div>
        ))}
      </ContenidoTarjeta>
    </Tarjeta>
  );
}

export default function PaginaAtenciones() {
  const navegar = useNavigate();
  const sucursalId = useSucursalActiva();
  const [nueva, setNueva] = useState(false);
  const [filtros, setFiltros] = useState({ pagina: 1, buscar: '', estado: '', desde: '', hasta: '' });
  const { data, isLoading } = useListado<Atencion>(['atenciones', 'lista'], '/atenciones', { ...filtros, sucursalId, limite: 15 });
  const actualizar = (cambios: Partial<typeof filtros>) => setFiltros({ ...filtros, pagina: 1, ...cambios });

  return (
    <>
      <EncabezadoPagina
        titulo="Atenciones"
        descripcion="Servicios realizados, con o sin cita previa."
        acciones={
          <Boton onClick={() => setNueva(true)}>
            <Scissors /> Nueva atención
          </Boton>
        }
      />
      <ColaSinConexion />
      <Tarjeta>
        <div className="grid gap-3 border-b border-borde p-4 sm:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 size-4 text-texto-suave" />
            <Entrada className="pl-9" placeholder="Cliente" value={filtros.buscar} onChange={(evento) => actualizar({ buscar: evento.target.value })} />
          </div>
          <Selector value={filtros.estado} onChange={(evento) => actualizar({ estado: evento.target.value })}>
            <option value="">Todos los estados</option>
            <option value="EN_CURSO">En curso</option>
            <option value="FINALIZADA">Finalizada</option>
            <option value="PAGADA">Pagada</option>
          </Selector>
          <Entrada type="date" value={filtros.desde} onChange={(evento) => actualizar({ desde: evento.target.value })} aria-label="Desde" />
          <Entrada type="date" value={filtros.hasta} onChange={(evento) => actualizar({ hasta: evento.target.value })} aria-label="Hasta" />
        </div>
        {isLoading ? (
          <Cargando />
        ) : data?.datos.length === 0 ? (
          <div className="p-6">
            <EstadoVacio titulo="Sin atenciones registradas" />
          </div>
        ) : (
          <Tabla>
            <thead>
              <tr>
                <Th>Fecha</Th>
                <Th>Cliente</Th>
                <Th>Servicios</Th>
                <Th>Barbero</Th>
                <Th>Total</Th>
                <Th>Valoración</Th>
                <Th>Estado</Th>
              </tr>
            </thead>
            <tbody>
              {data?.datos.map((atencion) => (
                <Fila key={atencion.id} className="cursor-pointer" onClick={() => navegar(`/panel/atenciones/${atencion.id}`)}>
                  <Td className="whitespace-nowrap">{fechaHora(atencion.inicio)}</Td>
                  <Td>
                    {atencion.cliente?.nombreCompleto ?? (
                      <span>
                        {atencion.nombreClienteLibre} <span className="text-xs text-texto-suave">(sin cuenta)</span>
                      </span>
                    )}
                  </Td>
                  <Td className="max-w-56 truncate">{atencion.detallesServicio.map((detalle) => detalle.nombre).join(', ')}</Td>
                  <Td>{atencion.barbero.nombreCompleto}</Td>
                  <Td className="font-semibold">{moneda(atencion.total)}</Td>
                  <Td>{atencion.valoracion ? <Estrellas valor={atencion.valoracion.puntuacion} tamano="size-3.5" /> : '—'}</Td>
                  <Td>
                    <InsigniaEstado estado={atencion.estado} />
                  </Td>
                </Fila>
              ))}
            </tbody>
          </Tabla>
        )}
        <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </Tarjeta>
      <DialogoNuevaAtencion abierto={nueva} alCambiar={setNueva} sucursalId={sucursalId} />
    </>
  );
}
