import { useState } from 'react';
import { CalendarPlus, Search } from 'lucide-react';
import { useListado, useSucursalActiva } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import type { Cita, Cliente, EstadoCita, EventoCalendario } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Campo } from '@/componentes/comunes/campo';
import { fechaHora, moneda } from '@/lib/utilidades';
import { AsistenteReserva } from '../componentes/asistente-reserva';
import { BuscadorCliente } from '@/funcionalidades/clientes/componentes/buscador-cliente';
import { DialogoEvento } from '@/funcionalidades/agenda/componentes/dialogo-evento';
import { useAgendaEnVivo } from '@/funcionalidades/agenda/use-agenda-en-vivo';

const ESTADOS: EstadoCita[] = ['PENDIENTE', 'CONFIRMADA', 'COMPLETADA', 'CANCELADA', 'NO_SE_PRESENTO'];

export default function PaginaCitas() {
  const sucursalId = useSucursalActiva();
  const esGestion = useSesion((estado) => estado.tieneRol('ADMINISTRADOR', 'ENCARGADO'));
  const [filtros, setFiltros] = useState({ pagina: 1, buscar: '', estados: '', desde: '', hasta: '' });
  const [nueva, setNueva] = useState(false);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [elegida, setElegida] = useState<Cita | null>(null);
  useAgendaEnVivo(sucursalId);
  const { data, isLoading } = useListado<Cita>(['citas', 'lista'], '/citas', { ...filtros, sucursalId, limite: 15, orden: 'DESC' });
  const actualizar = (cambios: Partial<typeof filtros>) => setFiltros({ ...filtros, pagina: 1, ...cambios });

  return (
    <>
      <EncabezadoPagina
        titulo="Citas"
        descripcion="Reservas en línea y registradas por el personal."
        acciones={
          esGestion && (
            <Boton onClick={() => setNueva(true)} disabled={!sucursalId}>
              <CalendarPlus /> Nueva cita
            </Boton>
          )
        }
      />
      <Tarjeta>
        <div className="grid gap-3 border-b border-borde p-4 sm:grid-cols-4">
          <div className="relative sm:col-span-1">
            <Search className="absolute left-3 top-3 size-4 text-texto-suave" />
            <Entrada className="pl-9" placeholder="Código o cliente" value={filtros.buscar} onChange={(evento) => actualizar({ buscar: evento.target.value })} />
          </div>
          <Selector value={filtros.estados} onChange={(evento) => actualizar({ estados: evento.target.value })}>
            <option value="">Todos los estados</option>
            {ESTADOS.map((estado) => (
              <option key={estado} value={estado}>
                {estado.replace(/_/g, ' ').toLowerCase()}
              </option>
            ))}
          </Selector>
          <Entrada type="date" value={filtros.desde} onChange={(evento) => actualizar({ desde: evento.target.value })} aria-label="Desde" />
          <Entrada type="date" value={filtros.hasta} onChange={(evento) => actualizar({ hasta: evento.target.value })} aria-label="Hasta" />
        </div>
        {isLoading ? (
          <Cargando />
        ) : data?.datos.length === 0 ? (
          <div className="p-6">
            <EstadoVacio titulo="No hay citas con esos filtros" />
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
                <Th>Estado</Th>
              </tr>
            </thead>
            <tbody>
              {data?.datos.map((cita) => (
                <Fila key={cita.id} className="cursor-pointer" onClick={() => setElegida(cita)}>
                  <Td className="whitespace-nowrap">
                    <p className="font-semibold">{fechaHora(cita.inicio)}</p>
                    <p className="font-mono text-xs text-texto-suave">{cita.codigoReferencia}</p>
                  </Td>
                  <Td>{cita.cliente.nombreCompleto}</Td>
                  <Td className="max-w-56 truncate">{cita.detallesServicio.map((detalle) => detalle.nombre).join(', ')}</Td>
                  <Td>{cita.barbero.nombreCompleto}</Td>
                  <Td className="font-semibold">{moneda(cita.precioTotal)}</Td>
                  <Td>
                    <InsigniaEstado estado={cita.estado} />
                  </Td>
                </Fila>
              ))}
            </tbody>
          </Tabla>
        )}
        <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </Tarjeta>

      <Dialogo abierto={nueva} alCambiar={setNueva} titulo="Nueva cita" descripcion="Reserva telefónica o presencial" ancho="xl">
        <div className="flex flex-col gap-5">
          <Campo etiqueta="Cliente">
            <BuscadorCliente seleccionado={cliente} alSeleccionar={setCliente} />
          </Campo>
          {cliente && sucursalId && (
            <AsistenteReserva
              modoPersonal
              clienteId={cliente.id}
              sucursalInicial={sucursalId}
              alCompletar={() => {
                setNueva(false);
                setCliente(null);
              }}
            />
          )}
        </div>
      </Dialogo>
      {elegida && (
        <DialogoEvento
          evento={{
            id: elegida.id,
            tipo: 'CITA',
            titulo: elegida.cliente.nombreCompleto,
            inicio: elegida.inicio,
            fin: elegida.fin,
            estado: elegida.estado,
            barberoId: elegida.barberoId,
            sucursalId: elegida.sucursalId,
            detalle: {},
          } satisfies EventoCalendario}
          alCerrar={() => setElegida(null)}
        />
      )}
    </>
  );
}
