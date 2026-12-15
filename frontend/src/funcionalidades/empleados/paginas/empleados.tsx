import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus } from 'lucide-react';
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
import { Insignia, InsigniaEstado } from '@/componentes/ui/insignia';
import { FormularioEmpleado } from '../componentes/formulario-empleado';

const HORARIOS = { COMPLETO: 'Completo', MEDIO_TIEMPO: 'Medio tiempo', FINES_SEMANA: 'Fines de semana' };

export default function PaginaEmpleados() {
  const navegar = useNavigate();
  const sucursalId = useSucursalActiva();
  const [filtros, setFiltros] = useState({ pagina: 1, buscar: '', cargo: '', estado: '' });
  const [nuevo, setNuevo] = useState(false);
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
                <Fila key={empleado.id} className="cursor-pointer" onClick={() => navegar(`/panel/empleados/${empleado.id}`)}>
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
    </>
  );
}
