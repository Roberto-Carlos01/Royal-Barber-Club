import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CalendarDays, GraduationCap, MapPin, Pencil, Plus, Trash2, User, Users } from 'lucide-react';
import { useListado, useMutacion, useSucursalActiva, useSucursales, enviar } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import type { Capacitacion, Empleado, Marca, TipoCapacitacion } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Campo } from '@/componentes/comunes/campo';
import { Confirmar } from '@/componentes/comunes/confirmar';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { Casilla, Entrada, Selector } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia } from '@/componentes/ui/insignia';
import { cn, dayjs, hoyIso } from '@/lib/utilidades';

interface DatosCapacitacion {
  tipo: TipoCapacitacion;
  tematica: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  lugar: string;
  instructor: string;
  sucursalId: string;
  marcaId: string;
  bloquearAgenda: boolean;
}

function FormularioCapacitacion({ capacitacion, alCerrar }: { capacitacion: Capacitacion | null; alCerrar: () => void }) {
  const sucursalActiva = useSucursalActiva();
  const { data: sucursales } = useSucursales();
  const { data: marcas } = useListado<Marca>(['marcas', 'selector'], '/marcas', { limite: 100 });
  const formulario = useForm<DatosCapacitacion>({
    defaultValues: {
      tipo: capacitacion?.tipo ?? 'CAPACITACION',
      tematica: capacitacion?.tematica ?? '',
      fecha: capacitacion?.fecha ?? hoyIso(),
      horaInicio: capacitacion?.horaInicio.slice(0, 5) ?? '09:00',
      horaFin: capacitacion?.horaFin.slice(0, 5) ?? '11:00',
      lugar: capacitacion?.lugar ?? '',
      instructor: capacitacion?.instructor ?? '',
      sucursalId: capacitacion?.sucursalId ?? sucursalActiva ?? '',
      marcaId: capacitacion?.marcaId ?? '',
      bloquearAgenda: capacitacion?.bloquearAgenda ?? true,
    },
  });
  const sucursalId = formulario.watch('sucursalId');
  const { data: empleados } = useListado<Empleado>(['empleados', 'capacitacion', sucursalId], '/empleados', { sucursalId, limite: 100 }, Boolean(sucursalId));
  const [asistentes, setAsistentes] = useState<string[]>(capacitacion?.asistentes.map((asistente) => asistente.id) ?? []);
  const guardar = useMutacion(
    (datos: DatosCapacitacion) => {
      const cuerpo = { ...datos, asistentesIds: asistentes, ...(datos.marcaId ? {} : { marcaId: undefined }) };
      return capacitacion ? enviar.patch(`/capacitaciones/${capacitacion.id}`, cuerpo) : enviar.post('/capacitaciones', cuerpo);
    },
    { exito: 'Capacitación guardada', invalidar: [['capacitaciones'], ['agenda']], alTerminar: alCerrar },
  );

  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo={capacitacion ? 'Editar capacitación' : 'Nueva capacitación o reunión'}
      ancho="lg"
      pie={
        <Boton cargando={guardar.isPending} onClick={formulario.handleSubmit((datos) => guardar.mutate(datos))}>
          Guardar
        </Boton>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Tipo">
          <Selector {...formulario.register('tipo')}>
            <option value="CAPACITACION">Capacitación</option>
            <option value="REUNION">Reunión interna</option>
          </Selector>
        </Campo>
        <Campo etiqueta="Sucursal">
          <Selector {...formulario.register('sucursalId', { required: true })}>
            <option value="">Seleccione</option>
            {sucursales?.map((sucursal) => (
              <option key={sucursal.id} value={sucursal.id}>
                {sucursal.nombre}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo etiqueta="Temática" className="sm:col-span-2">
          <Entrada {...formulario.register('tematica', { required: true })} />
        </Campo>
        <Campo etiqueta="Fecha">
          <Entrada type="date" {...formulario.register('fecha', { required: true })} />
        </Campo>
        <div className="grid grid-cols-2 gap-2">
          <Campo etiqueta="Inicio">
            <Entrada type="time" {...formulario.register('horaInicio', { required: true })} />
          </Campo>
          <Campo etiqueta="Fin">
            <Entrada type="time" {...formulario.register('horaFin', { required: true })} />
          </Campo>
        </div>
        <Campo etiqueta="Lugar">
          <Entrada {...formulario.register('lugar', { required: true })} />
        </Campo>
        <Campo etiqueta="Instructor">
          <Entrada {...formulario.register('instructor', { required: true })} />
        </Campo>
        <Campo etiqueta="Marca (seminario)" className="sm:col-span-2">
          <Selector {...formulario.register('marcaId')}>
            <option value="">Ninguna</option>
            {marcas?.datos.map((marca) => (
              <option key={marca.id} value={marca.id}>
                {marca.nombre}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo etiqueta="Barberos asistentes" className="sm:col-span-2">
          <div className="flex flex-wrap gap-2">
            {empleados?.datos.map((empleado) => (
              <button
                key={empleado.id}
                type="button"
                onClick={() =>
                  setAsistentes(asistentes.includes(empleado.id) ? asistentes.filter((valor) => valor !== empleado.id) : [...asistentes, empleado.id])
                }
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm font-semibold',
                  asistentes.includes(empleado.id) ? 'border-primario bg-primario text-primario-texto' : 'border-borde',
                )}
              >
                {empleado.nombreCompleto}
              </button>
            ))}
          </div>
        </Campo>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <Casilla {...formulario.register('bloquearAgenda')} /> Bloquear la agenda de los asistentes durante la capacitación
        </label>
      </form>
    </Dialogo>
  );
}

export default function PaginaCapacitaciones() {
  const sucursalId = useSucursalActiva();
  const esGestion = useSesion((estado) => estado.tieneRol('ADMINISTRADOR', 'ENCARGADO'));
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState<Capacitacion | null | undefined>(undefined);
  const { data, isLoading } = useListado<Capacitacion>(['capacitaciones'], '/capacitaciones', { sucursalId, pagina, limite: 12 });
  const eliminar = useMutacion((id: string) => enviar.eliminar(`/capacitaciones/${id}`), { exito: 'Capacitación eliminada', invalidar: [['capacitaciones'], ['agenda']] });

  return (
    <>
      <EncabezadoPagina
        titulo="Capacitaciones y reuniones"
        descripcion="Formación del equipo, seminarios de marcas y reuniones internas."
        acciones={
          esGestion && (
            <Boton onClick={() => setEditando(null)}>
              <Plus /> Nueva
            </Boton>
          )
        }
      />
      {isLoading ? (
        <Cargando />
      ) : data?.datos.length === 0 ? (
        <EstadoVacio titulo="Sin capacitaciones registradas" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data?.datos.map((capacitacion) => (
            <Tarjeta key={capacitacion.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <Insignia tono={capacitacion.tipo === 'REUNION' ? 'acento' : 'primario'}>
                  <GraduationCap className="size-3.5" /> {capacitacion.tipo === 'REUNION' ? 'Reunión' : 'Capacitación'}
                </Insignia>
                {dayjs(capacitacion.fecha).isBefore(dayjs(), 'day') && <Insignia>Realizada</Insignia>}
              </div>
              <h3 className="mt-3 font-titulo text-sm">{capacitacion.tematica}</h3>
              <ul className="mt-3 flex flex-1 flex-col gap-1.5 text-sm text-texto-suave">
                <li className="flex items-center gap-2">
                  <CalendarDays className="size-4" /> {dayjs(capacitacion.fecha).format('DD/MM/YYYY')} · {capacitacion.horaInicio.slice(0, 5)} – {capacitacion.horaFin.slice(0, 5)}
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="size-4" /> {capacitacion.lugar} ({capacitacion.sucursal?.nombre})
                </li>
                <li className="flex items-center gap-2">
                  <User className="size-4" /> {capacitacion.instructor}
                  {capacitacion.marca && ` · ${capacitacion.marca.nombre}`}
                </li>
                <li className="flex items-start gap-2">
                  <Users className="mt-0.5 size-4 shrink-0" /> {capacitacion.asistentes.map((asistente) => asistente.nombreCompleto).join(', ') || 'Sin asistentes'}
                </li>
              </ul>
              {esGestion && (
                <div className="mt-4 flex gap-2 border-t border-borde pt-3">
                  <Boton tamano="sm" variante="contorno" onClick={() => setEditando(capacitacion)}>
                    <Pencil /> Editar
                  </Boton>
                  <Confirmar
                    titulo="Eliminar capacitación"
                    mensaje="También se liberarán los bloqueos de agenda asociados."
                    peligro
                    alConfirmar={() => eliminar.mutateAsync(capacitacion.id)}
                    disparador={(abrir) => (
                      <Boton tamano="sm" variante="fantasma" onClick={abrir}>
                        <Trash2 /> Eliminar
                      </Boton>
                    )}
                  />
                </div>
              )}
            </Tarjeta>
          ))}
        </div>
      )}
      <Paginador meta={data?.meta} alCambiar={setPagina} />
      {editando !== undefined && <FormularioCapacitacion capacitacion={editando} alCerrar={() => setEditando(undefined)} />}
    </>
  );
}
