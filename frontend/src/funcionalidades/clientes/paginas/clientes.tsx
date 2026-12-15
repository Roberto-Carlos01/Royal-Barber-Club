import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Search, UserPlus } from 'lucide-react';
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
import { Insignia } from '@/componentes/ui/insignia';
import { FormularioCliente } from '../componentes/formulario-cliente';

export default function PaginaClientes() {
  const navegar = useNavigate();
  const [filtros, setFiltros] = useState({ pagina: 1, buscar: '', soloFrecuentes: false });
  const [nuevo, setNuevo] = useState(false);
  const { data, isLoading } = useListado<Cliente>(['clientes', 'lista'], '/clientes', { ...filtros, soloFrecuentes: filtros.soloFrecuentes || undefined, limite: 15 });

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
                <Fila key={cliente.id} className="cursor-pointer" onClick={() => navegar(`/panel/clientes/${cliente.id}`)}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar nombre={cliente.nombreCompleto} foto={cliente.fotoUrl} />
                      <div>
                        <p className="flex items-center gap-1 font-semibold">
                          {cliente.nombreCompleto}
                          {cliente.esFrecuente && <Award className="size-4 text-primario" />}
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
    </>
  );
}
