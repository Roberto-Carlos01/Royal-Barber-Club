import { useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { useListado, useMutacion, useSucursalActiva, enviar } from '@/api/consultas';
import type { Pago } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto, Entrada, Selector } from '@/componentes/ui/entrada';
import { Insignia, InsigniaEstado } from '@/componentes/ui/insignia';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Pestanas, ListaPestanas, Pestana } from '@/componentes/ui/pestanas';
import { fechaHora, haceTiempo, moneda } from '@/lib/utilidades';
import { useAgendaEnVivo } from '@/funcionalidades/agenda/use-agenda-en-vivo';

function DialogoRevision({ pago, alCerrar }: { pago: Pago; alCerrar: () => void }) {
  const [observacion, setObservacion] = useState('');
  const confirmar = useMutacion(() => enviar.patch(`/pagos/${pago.id}/confirmar`, observacion ? { observacion } : {}), {
    exito: 'Pago confirmado. La cita quedó confirmada.',
    invalidar: [['pagos'], ['agenda'], ['citas'], ['reportes']],
    alTerminar: alCerrar,
  });
  const rechazar = useMutacion(() => enviar.patch(`/pagos/${pago.id}/rechazar`, { motivo: observacion || 'Pago no verificado' }), {
    exito: 'Pago rechazado y reserva cancelada',
    invalidar: [['pagos'], ['agenda'], ['citas']],
    alTerminar: alCerrar,
  });
  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo="Verificar pago QR"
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
          <p className="text-sm text-texto-suave">Monto a verificar</p>
          <p className="font-cifra text-4xl">{moneda(pago.monto)}</p>
          <p className="mt-1 font-mono text-sm font-bold">{pago.codigoReferencia}</p>
        </div>
        {pago.cita && (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-texto-suave">Cliente</dt>
              <dd className="font-semibold">{pago.cita.cliente?.nombreCompleto}</dd>
            </div>
            <div>
              <dt className="text-texto-suave">Cita</dt>
              <dd className="font-semibold">{fechaHora(pago.cita.inicio)}</dd>
            </div>
            <div>
              <dt className="text-texto-suave">Barbero</dt>
              <dd className="font-semibold">{pago.cita.barbero?.nombreCompleto}</dd>
            </div>
            <div>
              <dt className="text-texto-suave">Reserva</dt>
              <dd className="font-mono text-xs">{pago.cita.codigoReferencia}</dd>
            </div>
          </dl>
        )}
        <p className="text-xs text-texto-suave">Verifica en tu banca móvil que el depósito con esta referencia y monto haya ingresado a la cuenta de la barbería.</p>
        <AreaTexto placeholder="Observación (opcional)" value={observacion} maxLength={300} onChange={(evento) => setObservacion(evento.target.value)} />
      </div>
    </Dialogo>
  );
}

export default function PaginaPagos() {
  const sucursalId = useSucursalActiva();
  useAgendaEnVivo(sucursalId);
  const [vista, setVista] = useState('pendientes');
  const [filtros, setFiltros] = useState({ pagina: 1, buscar: '', tipo: '', metodo: '' });
  const [revisando, setRevisando] = useState<Pago | null>(null);
  const parametros =
    vista === 'pendientes'
      ? { estado: 'PENDIENTE', tipo: 'ADELANTO', pagina: filtros.pagina, buscar: filtros.buscar }
      : { ...filtros, estado: vista === 'confirmados' ? 'CONFIRMADO' : 'RECHAZADO' };
  const { data, isLoading } = useListado<Pago>(['pagos', vista], '/pagos', { ...parametros, sucursalId, limite: 15 });

  return (
    <>
      <EncabezadoPagina titulo="Pagos" descripcion="Confirma adelantos QR para validar reservas en línea." />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Pestanas
          value={vista}
          onValueChange={(valor) => {
            setVista(valor);
            setFiltros({ ...filtros, pagina: 1 });
          }}
        >
          <ListaPestanas>
            <Pestana value="pendientes">Por confirmar</Pestana>
            <Pestana value="confirmados">Confirmados</Pestana>
            <Pestana value="rechazados">Rechazados</Pestana>
          </ListaPestanas>
        </Pestanas>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-3 size-4 text-texto-suave" />
            <Entrada
              className="w-56 pl-9"
              placeholder="Referencia o cliente"
              value={filtros.buscar}
              onChange={(evento) => setFiltros({ ...filtros, pagina: 1, buscar: evento.target.value })}
            />
          </div>
          {vista !== 'pendientes' && (
            <Selector className="w-36" value={filtros.tipo} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, tipo: evento.target.value })}>
              <option value="">Todo tipo</option>
              <option value="ADELANTO">Adelantos</option>
              <option value="ATENCION">Atenciones</option>
              <option value="VENTA">Ventas</option>
            </Selector>
          )}
        </div>
      </div>
      <Tarjeta>
        {isLoading ? (
          <Cargando />
        ) : data?.datos.length === 0 ? (
          <div className="p-6">
            <EstadoVacio titulo={vista === 'pendientes' ? 'No hay pagos por confirmar' : 'Sin registros'} />
          </div>
        ) : (
          <Tabla>
            <thead>
              <tr>
                <Th>Referencia</Th>
                <Th>Cliente / Concepto</Th>
                <Th>Tipo</Th>
                <Th>Método</Th>
                <Th>Monto</Th>
                <Th>Fecha</Th>
                <Th>Estado</Th>
                {vista === 'pendientes' && <Th />}
              </tr>
            </thead>
            <tbody>
              {data?.datos.map((pago) => (
                <Fila key={pago.id}>
                  <Td className="font-mono text-xs font-bold">{pago.codigoReferencia}</Td>
                  <Td>{pago.cita?.cliente?.nombreCompleto ?? pago.observacion ?? '—'}</Td>
                  <Td>
                    <Insignia>{pago.tipo}</Insignia>
                  </Td>
                  <Td>{pago.metodo}</Td>
                  <Td className="font-semibold">{moneda(pago.monto)}</Td>
                  <Td className="whitespace-nowrap text-xs text-texto-suave">{vista === 'pendientes' ? haceTiempo(pago.creadoEn) : fechaHora(pago.confirmadoEn ?? pago.creadoEn)}</Td>
                  <Td>
                    <InsigniaEstado estado={pago.estado} />
                  </Td>
                  {vista === 'pendientes' && (
                    <Td>
                      <Boton tamano="sm" onClick={() => setRevisando(pago)}>
                        Verificar
                      </Boton>
                    </Td>
                  )}
                </Fila>
              ))}
            </tbody>
          </Tabla>
        )}
        <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </Tarjeta>
      {revisando && <DialogoRevision pago={revisando} alCerrar={() => setRevisando(null)} />}
    </>
  );
}
