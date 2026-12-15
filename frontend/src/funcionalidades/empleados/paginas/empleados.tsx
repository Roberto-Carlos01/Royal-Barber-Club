import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Search, UserPlus } from 'lucide-react';
import { useListado, useSucursalActiva } from '@/api/consultas';
import type { Empleado } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Avatar } from '@/componentes/comunes/avatar';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia, InsigniaEstado } from '@/componentes/ui/insignia';
import { FormularioEmpleado } from '../componentes/formulario-empleado';

const HORARIOS = { COMPLETO: 'Completo', MEDIO_TIEMPO: 'Medio tiempo', FINES_SEMANA: 'Fines de semana' };

export default function PaginaEmpleados() {
  const sucursalId = useSucursalActiva();
  const [filtros, setFiltros] = useState({ pagina: 1, buscar: '', cargo: '', estado: '' });
  const [nuevo, setNuevo] = useState(false);
  const [seleccionado, setSeleccionado] = useState<Empleado | null>(null);
  const { data, isLoading } = useListado<Empleado>(['empleados'], '/empleados', { ...filtros, sucursalId, limite: 15 });

  return (
    <>
      <EncabezadoPagina
        titulo="Empleados"
        descripcion="Personal, horarios y estado de cada sucursal."
        acciones={
          <Boton onClick={() => setNuevo(true)}>
            <UserPlus /> Nuevo empleado
          </Boton>
        }
      />
      <Tarjeta>
        <div className="grid gap-3 border-b border-borde p-4 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-3 size-4 text-texto-suave" />
            <Entrada className="pl-9" placeholder="Nombre o CI" value={filtros.buscar} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, buscar: evento.target.value })} />
          </div>
          <Selector value={filtros.cargo} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, cargo: evento.target.value })}>
            <option value="">Todos los cargos</option>
            <option value="BARBERO">Barberos</option>
            <option value="ENCARGADO">Encargados</option>
          </Selector>
          <Selector value={filtros.estado} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, estado: evento.target.value })}>
            <option value="">Todos los estados</option>
            <option value="ACTIVO">Activo</option>
            <option value="PERMISO">Permiso</option>
            <option value="DIA_LIBRE">Día libre</option>
            <option value="VACACIONES">Vacaciones</option>
          </Selector>
        </div>
        {isLoading ? (
          <Cargando />
        ) : data?.datos.length === 0 ? (
          <div className="p-6">
            <EstadoVacio titulo="Sin empleados" />
          </div>
        ) : (
          <Tabla>
            <thead>
              <tr>
                <Th>Empleado</Th>
                <Th>Cargo</Th>
                <Th>Sucursal</Th>
                <Th>Horario</Th>
                <Th>Teléfono</Th>
                <Th>Estado</Th>
              </tr>
            </thead>
            <tbody>
              {data?.datos.map((empleado) => (
                <Fila key={empleado.id} className="cursor-pointer" onClick={() => setSeleccionado(empleado)}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar nombre={empleado.nombreCompleto} foto={empleado.fotoUrl} />
                      <div>
                        <p className="font-semibold">{empleado.nombreCompleto}</p>
                        <p className="text-xs text-texto-suave">CI {empleado.ci}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Insignia tono={empleado.cargo === 'ENCARGADO' ? 'primario' : 'neutro'}>{empleado.cargo === 'ENCARGADO' ? 'Encargado' : 'Barbero'}</Insignia>
                  </Td>
                  <Td>{empleado.sucursal?.nombre}</Td>
                  <Td>{HORARIOS[empleado.tipoHorario]}</Td>
                  <Td>{empleado.telefono}</Td>
                  <Td>
                    <InsigniaEstado estado={empleado.estado} />
                  </Td>
                </Fila>
              ))}
            </tbody>
          </Tabla>
        )}
        <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </Tarjeta>
      <FormularioEmpleado abierto={nuevo} alCambiar={setNuevo} />

      <Dialogo
        abierto={Boolean(seleccionado)}
        alCambiar={(abierto) => !abierto && setSeleccionado(null)}
        titulo={seleccionado?.nombreCompleto ?? 'Ficha de empleado'}
        descripcion={seleccionado ? `${seleccionado.cargo === 'ENCARGADO' ? 'Encargado' : 'Barbero'} · ${seleccionado.sucursal?.nombre ?? ''}` : undefined}
        pie={
          seleccionado && (
            <>
              <Boton variante="contorno" onClick={() => setSeleccionado(null)}>
                Cerrar
              </Boton>
              <Boton comoHijo>
                <Link to={`/panel/empleados/${seleccionado.id}`} onClick={() => setSeleccionado(null)}>
                  <ExternalLink /> Ver perfil completo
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
                <InsigniaEstado estado={seleccionado.estado} />
                <Insignia>{HORARIOS[seleccionado.tipoHorario]}</Insignia>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-superficie-2/60 p-4">
              <div>
                <dt className="text-xs text-texto-suave">Carnet</dt>
                <dd className="font-semibold">{seleccionado.ci}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-suave">Teléfono</dt>
                <dd className="font-semibold">{seleccionado.telefono}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-suave">Usuario</dt>
                <dd className="font-semibold">{seleccionado.usuario ? `@${seleccionado.usuario.nombreUsuario}` : '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-suave">Dirección</dt>
                <dd className="font-semibold">{seleccionado.direccion ?? '—'}</dd>
              </div>
            </dl>
          </div>
        )}
      </Dialogo>
    </>
  );
}
