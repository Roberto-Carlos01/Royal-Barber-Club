import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, CloudOff, ExternalLink, Scissors, Search, Trash2, Wallet } from 'lucide-react';
import { useConsulta, useListado, useMutacion, useSucursalActiva, enviar } from '@/api/consultas';
import type { Atencion } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta, EncabezadoTarjeta, TituloTarjeta, ContenidoTarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { Avatar } from '@/componentes/comunes/avatar';
import { Estrellas } from '@/funcionalidades/portal/paginas/historial';
import { fechaHora, moneda } from '@/lib/utilidades';
import { DialogoNuevaAtencion } from '../componentes/dialogo-nueva-atencion';
import { DialogoCobro } from '../componentes/dialogo-cobro';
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
          <div key={operacion.idLocal} className="flex items-center justify-between gap-3 rounded-xl bg-superficie-2 px-3 py-2 text-sm">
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

function DialogoDetalleAtencion({ atencionId, alCerrar, alCobrar }: { atencionId: string; alCerrar: () => void; alCobrar: (atencion: Atencion) => void }) {
  const { data: atencion, isLoading } = useConsulta<Atencion>(['atenciones', atencionId], `/atenciones/${atencionId}`);
  const finalizar = useMutacion(() => enviar.patch(`/atenciones/${atencionId}/finalizar`), {
    exito: 'Atención finalizada',
    invalidar: [['atenciones'], ['agenda']],
  });

  const pagada = atencion?.estado === 'PAGADA';
  const clienteNombre = atencion?.cliente?.nombreCompleto ?? atencion?.nombreClienteLibre ?? 'Cliente sin cuenta';

  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo={atencion ? clienteNombre : 'Detalle de atención'}
      descripcion={atencion ? `${fechaHora(atencion.inicio)} · ${atencion.sucursal.nombre}` : undefined}
      ancho="md"
      pie={
        atencion && (
          <>
            <Boton comoHijo variante="contorno">
              <Link to={`/panel/atenciones/${atencion.id}`} onClick={alCerrar}>
                <ExternalLink /> Editar completo
              </Link>
            </Boton>
            {!pagada && atencion.estado === 'EN_CURSO' && (
              <Boton variante="secundario" cargando={finalizar.isPending} onClick={() => finalizar.mutate(undefined)}>
                <CheckSquare /> Finalizar
              </Boton>
            )}
            {!pagada && (
              <Boton
                onClick={() => {
                  alCerrar();
                  alCobrar(atencion);
                }}
              >
                <Wallet /> Cobrar {moneda(atencion.saldoPendiente ?? atencion.total)}
              </Boton>
            )}
          </>
        )
      }
    >
      {isLoading || !atencion ? (
        <Cargando />
      ) : (
        <div className="flex flex-col gap-4 text-sm">
          <div className="flex items-center justify-between rounded-xl bg-superficie-2/60 p-3">
            <div className="flex items-center gap-3">
              <Avatar nombre={atencion.barbero.nombreCompleto} foto={atencion.barbero.fotoUrl} />
              <div>
                <p className="text-xs text-texto-suave">Barbero</p>
                <p className="font-semibold">{atencion.barbero.nombreCompleto}</p>
              </div>
            </div>
            <InsigniaEstado estado={atencion.estado} />
          </div>

          <div className="divide-y divide-borde rounded-xl border border-borde px-4">
            {atencion.detallesServicio.map((detalle) => (
              <div key={detalle.id} className="flex justify-between py-2.5">
                <span>{detalle.nombre}</span>
                <span className="font-semibold">{moneda(detalle.precioUnitario)}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1 rounded-xl bg-superficie-2/50 p-4">
            <div className="flex justify-between text-texto-suave">
              <span>Subtotal</span>
              <span>{moneda(atencion.subtotal)}</span>
            </div>
            {atencion.descuento > 0 && (
              <div className="flex justify-between text-texto-suave">
                <span>Descuentos</span>
                <span>- {moneda(atencion.descuento)}</span>
              </div>
            )}
            {Boolean(atencion.adelantoPagado) && (
              <div className="flex justify-between text-texto-suave">
                <span>Adelanto pagado</span>
                <span>- {moneda(atencion.adelantoPagado)}</span>
              </div>
            )}
            <div className="mt-1 flex justify-between border-t border-borde pt-2 font-cifra text-lg">
              <span>Total</span>
              <span>{moneda(atencion.total)}</span>
            </div>
          </div>

          {atencion.valoracion && (
            <div className="rounded-xl border border-borde p-3">
              <Estrellas valor={atencion.valoracion.puntuacion} />
              {atencion.valoracion.comentario && <p className="mt-1 text-xs italic text-texto-suave">“{atencion.valoracion.comentario}”</p>}
            </div>
          )}
        </div>
      )}
    </Dialogo>
  );
}

export default function PaginaAtenciones() {
  const sucursalId = useSucursalActiva();
  const [nueva, setNueva] = useState(false);
  const [detalleId, setDetalleId] = useState<string | null>(null);
  const [cobrando, setCobrando] = useState<Atencion | null>(null);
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
                <Fila key={atencion.id} className="cursor-pointer" onClick={() => setDetalleId(atencion.id)}>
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
      {detalleId && <DialogoDetalleAtencion atencionId={detalleId} alCerrar={() => setDetalleId(null)} alCobrar={setCobrando} />}
      {cobrando && <DialogoCobro atencion={cobrando} abierto={Boolean(cobrando)} alCambiar={(a) => !a && setCobrando(null)} />}
    </>
  );
}
