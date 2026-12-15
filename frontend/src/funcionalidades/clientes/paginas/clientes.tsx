import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ExternalLink, Search, UserPlus } from 'lucide-react';
import { useListado } from '@/api/consultas';
import type { Cliente } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Avatar } from '@/componentes/comunes/avatar';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { Casilla, Entrada } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia } from '@/componentes/ui/insignia';
import { FormularioCliente } from '../componentes/formulario-cliente';

export default function PaginaClientes() {
  const [filtros, setFiltros] = useState({ pagina: 1, buscar: '', soloFrecuentes: false });
  const [nuevo, setNuevo] = useState(false);
  const [seleccionado, setSeleccionado] = useState<Cliente | null>(null);
  const { data, isLoading } = useListado<Cliente>(['clientes', 'lista'], '/clientes', {
    ...filtros,
    soloFrecuentes: filtros.soloFrecuentes || undefined,
    limite: 15,
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Clientes"
        descripcion="Registro, historial y fidelidad de clientes."
        acciones={
          <Boton onClick={() => setNuevo(true)}>
            <UserPlus /> Nuevo cliente
          </Boton>
        }
      />
      <Tarjeta>
        <div className="flex flex-wrap items-center gap-4 border-b border-borde p-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-3 size-4 text-texto-suave" />
            <Entrada
              className="pl-9"
              placeholder="Nombre, usuario, CI o teléfono"
              value={filtros.buscar}
              onChange={(evento) => setFiltros({ ...filtros, pagina: 1, buscar: evento.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Casilla checked={filtros.soloFrecuentes} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, soloFrecuentes: evento.target.checked })} />
            Solo clientes frecuentes
          </label>
        </div>
        {isLoading ? (
          <Cargando />
        ) : data?.datos.length === 0 ? (
          <div className="p-6">
            <EstadoVacio titulo="No se encontraron clientes" />
          </div>
        ) : (
          <Tabla>
            <thead>
              <tr>
                <Th>Cliente</Th>
                <Th>CI</Th>
                <Th>Teléfono</Th>
                <Th>Barbero preferido</Th>
                <Th>Puntos</Th>
                <Th>Cuenta</Th>
              </tr>
            </thead>
            <tbody>
              {data?.datos.map((cliente) => (
                <Fila key={cliente.id} className="cursor-pointer" onClick={() => setSeleccionado(cliente)}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar nombre={cliente.nombreCompleto} foto={cliente.fotoUrl} />
                      <div>
                        <p className="flex items-center gap-1 font-semibold">
                          {cliente.nombreCompleto}
                          {cliente.esFrecuente && <Award className="size-4 text-acento" />}
                        </p>
                        {cliente.oficio && <p className="text-xs text-texto-suave">{cliente.oficio}</p>}
                      </div>
                    </div>
                  </Td>
                  <Td>{cliente.ci ?? '—'}</Td>
                  <Td>{cliente.telefono ?? '—'}</Td>
                  <Td>{cliente.barberoPreferido?.nombreCompleto ?? '—'}</Td>
                  <Td className="font-semibold">{cliente.puntos}</Td>
                  <Td>{cliente.usuario ? <Insignia tono="exito">@{cliente.usuario.nombreUsuario}</Insignia> : <Insignia>Sin cuenta</Insignia>}</Td>
                </Fila>
              ))}
            </tbody>
          </Tabla>
        )}
        <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </Tarjeta>
      <FormularioCliente abierto={nuevo} alCambiar={setNuevo} />

      <Dialogo
        abierto={Boolean(seleccionado)}
        alCambiar={(abierto) => !abierto && setSeleccionado(null)}
        titulo={seleccionado?.nombreCompleto ?? 'Ficha de cliente'}
        descripcion={seleccionado?.usuario ? `@${seleccionado.usuario.nombreUsuario} · ${seleccionado.usuario.correo}` : 'Cliente sin cuenta web'}
        pie={
          seleccionado && (
            <>
              <Boton variante="contorno" onClick={() => setSeleccionado(null)}>
                Cerrar
              </Boton>
              <Boton comoHijo>
                <Link to={`/panel/clientes/${seleccionado.id}`} onClick={() => setSeleccionado(null)}>
                  <ExternalLink /> Ver historial completo
                </Link>
              </Boton>
            </>
          )
        }
      >
        {seleccionado && (
          <div className="flex flex-col gap-4 text-sm">
            <div className="flex items-center gap-4">
              <Avatar nombre={seleccionado.nombreCompleto} foto={seleccionado.fotoUrl} className="size-16 text-lg" />
              <div className="flex flex-wrap gap-2">
                <Insignia tono="primario">{seleccionado.puntos} puntos</Insignia>
                {seleccionado.esFrecuente && <Insignia tono="exito">Cliente frecuente</Insignia>}
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-superficie-2/60 p-4">
              <div>
                <dt className="text-xs text-texto-suave">Carnet</dt>
                <dd className="font-semibold">{seleccionado.ci ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-suave">Teléfono</dt>
                <dd className="font-semibold">{seleccionado.telefono ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-suave">Oficio</dt>
                <dd className="font-semibold">{seleccionado.oficio ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-suave">Barbero preferido</dt>
                <dd className="font-semibold">{seleccionado.barberoPreferido?.nombreCompleto ?? 'Sin preferencia'}</dd>
              </div>
            </dl>
          </div>
        )}
      </Dialogo>
    </>
  );
}
