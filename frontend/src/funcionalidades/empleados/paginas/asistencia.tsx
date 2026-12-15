import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CalendarOff, LogIn, LogOut, Trash2 } from 'lucide-react';
import { useListado, useMutacion, useSucursalActiva, enviar } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import type { Asistencia, Ausencia, Empleado, TipoAusencia } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Campo } from '@/componentes/comunes/campo';
import { Confirmar } from '@/componentes/comunes/confirmar';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto, Entrada, Selector } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { Pestanas, ListaPestanas, Pestana, ContenidoPestana } from '@/componentes/ui/pestanas';
import { fecha, hora, hoyIso, dayjs } from '@/lib/utilidades';

function useEmpleadosSucursal(sucursalId?: string, habilitado = true) {
  return useListado<Empleado>(['empleados', 'selector'], '/empleados', { sucursalId, limite: 100 }, habilitado);
}

function TablaAsistencia({ esGestion, sucursalId }: { esGestion: boolean; sucursalId?: string }) {
  const [filtros, setFiltros] = useState({ pagina: 1, desde: dayjs().startOf('month').format('YYYY-MM-DD'), hasta: hoyIso(), empleadoId: '' });
  const { data: empleados } = useEmpleadosSucursal(sucursalId, esGestion);
  const { data, isLoading } = useListado<Asistencia>(['asistencia', 'lista'], '/asistencias', { ...filtros, sucursalId, limite: 20 });
  const [empleadoManual, setEmpleadoManual] = useState('');
  const invalidar = [['asistencia']];
  const ingreso = useMutacion(() => enviar.post('/asistencias/ingreso-manual', { empleadoId: empleadoManual }), { exito: 'Ingreso registrado', invalidar });
  const salida = useMutacion(() => enviar.post('/asistencias/salida-manual', { empleadoId: empleadoManual }), { exito: 'Salida registrada', invalidar });

  return (
    <Tarjeta>
      <div className="flex flex-wrap items-end gap-3 border-b border-borde p-4">
        {esGestion && (
          <Selector className="w-56" value={filtros.empleadoId} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, empleadoId: evento.target.value })}>
            <option value="">Todos los empleados</option>
            {empleados?.datos.map((empleado) => (
              <option key={empleado.id} value={empleado.id}>
                {empleado.nombreCompleto}
              </option>
            ))}
          </Selector>
        )}
        <Entrada type="date" className="w-40" value={filtros.desde} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, desde: evento.target.value })} />
        <Entrada type="date" className="w-40" value={filtros.hasta} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, hasta: evento.target.value })} />
        {esGestion && (
          <div className="ml-auto flex gap-2">
            <Selector className="w-48" value={empleadoManual} onChange={(evento) => setEmpleadoManual(evento.target.value)} aria-label="Empleado para marcar">
              <option value="">Marcar por…</option>
              {empleados?.datos.map((empleado) => (
                <option key={empleado.id} value={empleado.id}>
                  {empleado.nombreCompleto}
                </option>
              ))}
            </Selector>
            <Boton variante="exito" disabled={!empleadoManual} cargando={ingreso.isPending} onClick={() => ingreso.mutate(undefined)}>
              <LogIn /> Ingreso
            </Boton>
            <Boton variante="contorno" disabled={!empleadoManual} cargando={salida.isPending} onClick={() => salida.mutate(undefined)}>
              <LogOut /> Salida
            </Boton>
          </div>
        )}
      </div>
      {isLoading ? (
        <Cargando />
      ) : data?.datos.length === 0 ? (
        <div className="p-6">
          <EstadoVacio titulo="Sin registros de asistencia" />
        </div>
      ) : (
        <Tabla>
          <thead>
            <tr>
              <Th>Fecha</Th>
              <Th>Empleado</Th>
              <Th>Ingreso</Th>
              <Th>Salida</Th>
              <Th>Horas</Th>
            </tr>
          </thead>
          <tbody>
            {data?.datos.map((registro) => (
              <Fila key={registro.id}>
                <Td>{fecha(registro.fecha)}</Td>
                <Td>{registro.empleado?.nombreCompleto}</Td>
                <Td>{hora(registro.horaIngreso)}</Td>
                <Td>{registro.horaSalida ? hora(registro.horaSalida) : '—'}</Td>
                <Td className="font-semibold">{registro.horasTrabajadas ?? '—'}</Td>
              </Fila>
            ))}
          </tbody>
        </Tabla>
      )}
      <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
    </Tarjeta>
  );
}

interface DatosAusencia {
  empleadoId: string;
  tipo: TipoAusencia;
  fechaInicio: string;
  fechaFin: string;
  motivo: string;
}

function TablaAusencias({ esGestion, sucursalId }: { esGestion: boolean; sucursalId?: string }) {
  const [pagina, setPagina] = useState(1);
  const [nueva, setNueva] = useState(false);
  const { data: empleados } = useEmpleadosSucursal(sucursalId, esGestion);
  const { data, isLoading } = useListado<Ausencia>(['ausencias'], '/ausencias', { sucursalId, pagina, limite: 20 });
  const formulario = useForm<DatosAusencia>({ defaultValues: { tipo: 'PERMISO', fechaInicio: hoyIso(), fechaFin: hoyIso(), motivo: '' } });
  const invalidar = [['ausencias'], ['empleados']];
  const crear = useMutacion(
    (datos: DatosAusencia) => enviar.post('/ausencias', { ...datos, ...(datos.motivo ? {} : { motivo: undefined }) }),
    { exito: 'Ausencia registrada', invalidar, alTerminar: () => setNueva(false) },
  );
  const eliminar = useMutacion((id: string) => enviar.eliminar(`/ausencias/${id}`), { exito: 'Ausencia eliminada', invalidar });

  return (
    <Tarjeta>
      {esGestion && (
        <div className="flex justify-end border-b border-borde p-4">
          <Boton onClick={() => setNueva(true)}>
            <CalendarOff /> Registrar ausencia
          </Boton>
        </div>
      )}
      {isLoading ? (
        <Cargando />
      ) : data?.datos.length === 0 ? (
        <div className="p-6">
          <EstadoVacio titulo="Sin permisos, vacaciones ni días libres registrados" />
        </div>
      ) : (
        <Tabla>
          <thead>
            <tr>
              <Th>Empleado</Th>
              <Th>Tipo</Th>
              <Th>Desde</Th>
              <Th>Hasta</Th>
              <Th>Motivo</Th>
              {esGestion && <Th />}
            </tr>
          </thead>
          <tbody>
            {data?.datos.map((ausencia) => (
              <Fila key={ausencia.id}>
                <Td>{ausencia.empleado?.nombreCompleto}</Td>
                <Td>
                  <InsigniaEstado estado={ausencia.tipo} />
                </Td>
                <Td>{fecha(ausencia.fechaInicio)}</Td>
                <Td>{fecha(ausencia.fechaFin)}</Td>
                <Td className="text-texto-suave">{ausencia.motivo ?? '—'}</Td>
                {esGestion && (
                  <Td>
                    <Confirmar
                      titulo="Eliminar ausencia"
                      mensaje="El estado del empleado se recalculará."
                      peligro
                      alConfirmar={() => eliminar.mutateAsync(ausencia.id)}
                      disparador={(abrir) => (
                        <Boton variante="fantasma" tamano="icono" onClick={abrir} aria-label="Eliminar">
                          <Trash2 />
                        </Boton>
                      )}
                    />
                  </Td>
                )}
              </Fila>
            ))}
          </tbody>
        </Tabla>
      )}
      <Paginador meta={data?.meta} alCambiar={setPagina} />
      <Dialogo
        abierto={nueva}
        alCambiar={setNueva}
        titulo="Registrar ausencia"
        pie={
          <Boton cargando={crear.isPending} onClick={formulario.handleSubmit((datos) => crear.mutate(datos))}>
            Guardar
          </Boton>
        }
      >
        <form className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Empleado" className="sm:col-span-2">
            <Selector {...formulario.register('empleadoId', { required: true })}>
              <option value="">Seleccione</option>
              {empleados?.datos.map((empleado) => (
                <option key={empleado.id} value={empleado.id}>
                  {empleado.nombreCompleto}
                </option>
              ))}
            </Selector>
          </Campo>
          <Campo etiqueta="Tipo" className="sm:col-span-2">
            <Selector {...formulario.register('tipo')}>
              <option value="PERMISO">Permiso</option>
              <option value="DIA_LIBRE">Día libre</option>
              <option value="VACACIONES">Vacaciones</option>
            </Selector>
          </Campo>
          <Campo etiqueta="Desde">
            <Entrada type="date" {...formulario.register('fechaInicio', { required: true })} />
          </Campo>
          <Campo etiqueta="Hasta">
            <Entrada type="date" {...formulario.register('fechaFin', { required: true })} />
          </Campo>
          <Campo etiqueta="Motivo" className="sm:col-span-2">
            <AreaTexto maxLength={300} {...formulario.register('motivo')} />
          </Campo>
        </form>
      </Dialogo>
    </Tarjeta>
  );
}

export default function PaginaAsistencia() {
  const sucursalId = useSucursalActiva();
  const esGestion = useSesion((estado) => estado.tieneRol('ADMINISTRADOR', 'ENCARGADO'));
  return (
    <>
      <EncabezadoPagina titulo="Asistencia y ausencias" descripcion="Control de ingreso, salida, permisos, días libres y vacaciones." />
      <Pestanas defaultValue="asistencia">
        <ListaPestanas>
          <Pestana value="asistencia">Asistencia</Pestana>
          <Pestana value="ausencias">Permisos y vacaciones</Pestana>
        </ListaPestanas>
        <ContenidoPestana value="asistencia">
          <TablaAsistencia esGestion={esGestion} sucursalId={sucursalId} />
        </ContenidoPestana>
        <ContenidoPestana value="ausencias">
          <TablaAusencias esGestion={esGestion} sucursalId={sucursalId} />
        </ContenidoPestana>
      </Pestanas>
    </>
  );
}
