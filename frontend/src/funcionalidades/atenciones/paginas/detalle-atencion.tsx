import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckSquare, Pencil, Wallet } from 'lucide-react';
import { useConsulta, useMutacion, enviar } from '@/api/consultas';
import type { Atencion } from '@/tipos/contratos';
import { Cargando, MensajeError } from '@/componentes/comunes/estados';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta } from '@/componentes/ui/tarjeta';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto } from '@/componentes/ui/entrada';
import { Avatar } from '@/componentes/comunes/avatar';
import { Estrellas } from '@/funcionalidades/portal/paginas/historial';
import { fechaHora, moneda } from '@/lib/utilidades';
import { SelectorServicios } from '../componentes/selector-servicios';
import { DialogoCobro } from '../componentes/dialogo-cobro';
import { useCatalogoOffline } from '../use-catalogo-offline';

export default function PaginaDetalleAtencion() {
  const { id } = useParams();
  const { data: atencion, isLoading, error } = useConsulta<Atencion>(['atenciones', id], `/atenciones/${id}`);
  const { servicios, combos } = useCatalogoOffline();
  const [editando, setEditando] = useState(false);
  const [cobrando, setCobrando] = useState(false);
  const [serviciosIds, setServiciosIds] = useState<string[]>([]);
  const [combosIds, setCombosIds] = useState<string[]>([]);
  const [detalles, setDetalles] = useState('');

  useEffect(() => {
    if (atencion) {
      setServiciosIds(atencion.detallesServicio.filter((d) => d.servicioId).map((d) => d.servicioId as string));
      setCombosIds(atencion.detallesServicio.filter((d) => d.comboId).map((d) => d.comboId as string));
      setDetalles(atencion.detalles ?? '');
    }
  }, [atencion]);

  const guardar = useMutacion(() => enviar.patch(`/atenciones/${id}`, { serviciosIds, combosIds, detalles }), {
    exito: 'Atención actualizada',
    invalidar: [['atenciones']],
    alTerminar: () => setEditando(false),
  });
  const finalizar = useMutacion(() => enviar.patch(`/atenciones/${id}/finalizar`), { exito: 'Atención finalizada', invalidar: [['atenciones'], ['agenda']] });

  if (isLoading) {
    return <Cargando />;
  }
  if (error || !atencion) {
    return <MensajeError error={error} />;
  }
  const pagada = atencion.estado === 'PAGADA';
  const clienteNombre = atencion.cliente?.nombreCompleto ?? atencion.nombreClienteLibre ?? 'Cliente';

  return (
    <>
      <Link to="/panel/atenciones" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-texto-suave hover:text-primario">
        <ArrowLeft className="size-4" /> Atenciones
      </Link>
      <EncabezadoPagina
        titulo={clienteNombre}
        descripcion={`${fechaHora(atencion.inicio)} · ${atencion.sucursal.nombre}`}
        acciones={
          !pagada && (
            <>
              {atencion.estado === 'EN_CURSO' && (
                <Boton variante="contorno" cargando={finalizar.isPending} onClick={() => finalizar.mutate(undefined)}>
                  <CheckSquare /> Finalizar
                </Boton>
              )}
              <Boton onClick={() => setCobrando(true)}>
                <Wallet /> Cobrar {moneda(atencion.saldoPendiente)}
              </Boton>
            </>
          )
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Tarjeta>
          <EncabezadoTarjeta className="flex-row items-center justify-between">
            <TituloTarjeta>Servicios</TituloTarjeta>
            {!pagada && !editando && (
              <Boton variante="fantasma" tamano="sm" onClick={() => setEditando(true)}>
                <Pencil /> Editar
              </Boton>
            )}
          </EncabezadoTarjeta>
          <ContenidoTarjeta>
            {editando ? (
              <div className="flex flex-col gap-4">
                <SelectorServicios
                  servicios={servicios}
                  combos={combos}
                  serviciosIds={serviciosIds}
                  combosIds={combosIds}
                  alCambiar={(nuevosServicios, nuevosCombos) => {
                    setServiciosIds(nuevosServicios);
                    setCombosIds(nuevosCombos);
                  }}
                />
                <AreaTexto value={detalles} onChange={(evento) => setDetalles(evento.target.value)} placeholder="Detalles" />
                <div className="flex gap-2">
                  <Boton cargando={guardar.isPending} disabled={serviciosIds.length + combosIds.length === 0} onClick={() => guardar.mutate(undefined)}>
                    Guardar
                  </Boton>
                  <Boton variante="contorno" onClick={() => setEditando(false)}>
                    Cancelar
                  </Boton>
                </div>
              </div>
            ) : (
              <>
                {atencion.detallesServicio.map((detalle) => (
                  <div key={detalle.id} className="flex justify-between border-b border-borde/60 py-2 text-sm">
                    <span>{detalle.nombre}</span>
                    <span className="font-semibold">{moneda(detalle.precioUnitario)}</span>
                  </div>
                ))}
                <div className="mt-3 flex flex-col gap-1 text-sm">
                  <div className="flex justify-between text-texto-suave">
                    <span>Subtotal</span>
                    <span>{moneda(atencion.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-texto-suave">
                    <span>Descuentos</span>
                    <span>- {moneda(atencion.descuento)}</span>
                  </div>
                  {Boolean(atencion.adelantoPagado) && (
                    <div className="flex justify-between text-texto-suave">
                      <span>Adelanto pagado</span>
                      <span>- {moneda(atencion.adelantoPagado)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-cifra text-xl">
                    <span>Total</span>
                    <span>{moneda(atencion.total)}</span>
                  </div>
                </div>
                {atencion.detalles && <p className="mt-4 rounded-lg bg-superficie-2 p-3 text-sm">{atencion.detalles}</p>}
              </>
            )}
          </ContenidoTarjeta>
        </Tarjeta>
        <div className="flex flex-col gap-6">
          <Tarjeta className="p-5">
            <div className="flex items-center justify-between">
              <InsigniaEstado estado={atencion.estado} />
              {atencion.citaId && <span className="text-xs text-texto-suave">Con cita previa</span>}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Avatar nombre={atencion.barbero.nombreCompleto} foto={atencion.barbero.fotoUrl} />
              <div>
                <p className="text-xs text-texto-suave">Barbero</p>
                <p className="font-semibold">{atencion.barbero.nombreCompleto}</p>
              </div>
            </div>
            {atencion.cliente && (
              <Link to={`/panel/clientes/${atencion.cliente.id}`} className="mt-4 flex items-center gap-3 hover:text-primario">
                <Avatar nombre={atencion.cliente.nombreCompleto} foto={atencion.cliente.fotoUrl} />
                <div>
                  <p className="text-xs text-texto-suave">Cliente · {atencion.cliente.puntos} puntos</p>
                  <p className="font-semibold">{atencion.cliente.nombreCompleto}</p>
                </div>
              </Link>
            )}
          </Tarjeta>
          {atencion.valoracion && (
            <Tarjeta className="p-5">
              <p className="text-xs font-bold text-texto-suave">Valoración del cliente</p>
              <div className="mt-2">
                <Estrellas valor={atencion.valoracion.puntuacion} />
              </div>
              {atencion.valoracion.comentario && <p className="mt-2 text-sm italic">“{atencion.valoracion.comentario}”</p>}
            </Tarjeta>
          )}
        </div>
      </div>
      <DialogoCobro atencion={atencion} abierto={cobrando} alCambiar={setCobrando} />
    </>
  );
}
