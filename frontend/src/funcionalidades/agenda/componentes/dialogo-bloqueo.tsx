import { useForm } from 'react-hook-form';
import { useMutacion, enviar } from '@/api/consultas';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Campo } from '@/componentes/comunes/campo';
import type { Empleado } from '@/tipos/contratos';

interface DatosBloqueo {
  empleadoId: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  motivo: string;
}

interface Propiedades {
  abierto: boolean;
  alCambiar: (abierto: boolean) => void;
  sucursalId: string;
  barberos: Empleado[];
  fecha: string;
}

export function DialogoBloqueo({ abierto, alCambiar, sucursalId, barberos, fecha }: Propiedades) {
  const formulario = useForm<DatosBloqueo>({ values: { empleadoId: '', fecha, horaInicio: '13:00', horaFin: '14:00', motivo: 'Descanso' } });
  const crear = useMutacion(
    (datos: DatosBloqueo) =>
      enviar.post('/agenda/bloqueos', {
        sucursalId,
        ...(datos.empleadoId ? { empleadoId: datos.empleadoId } : {}),
        inicio: `${datos.fecha}T${datos.horaInicio}:00-04:00`,
        fin: `${datos.fecha}T${datos.horaFin}:00-04:00`,
        motivo: datos.motivo,
      }),
    { exito: 'Horario bloqueado', invalidar: [['agenda']], alTerminar: () => alCambiar(false) },
  );

  return (
    <Dialogo
      abierto={abierto}
      alCambiar={alCambiar}
      titulo="Bloquear horario"
      descripcion="Para descansos, reuniones o capacitaciones. No se podrán reservar citas en ese rango."
      pie={
        <Boton cargando={crear.isPending} onClick={formulario.handleSubmit((datos) => crear.mutate(datos))}>
          Guardar bloqueo
        </Boton>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Barbero" className="sm:col-span-2">
          <Selector {...formulario.register('empleadoId')}>
            <option value="">Toda la sucursal</option>
            {barberos.map((barbero) => (
              <option key={barbero.id} value={barbero.id}>
                {barbero.nombreCompleto}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo etiqueta="Fecha" className="sm:col-span-2">
          <Entrada type="date" {...formulario.register('fecha', { required: true })} />
        </Campo>
        <Campo etiqueta="Desde">
          <Entrada type="time" {...formulario.register('horaInicio', { required: true })} />
        </Campo>
        <Campo etiqueta="Hasta">
          <Entrada type="time" {...formulario.register('horaFin', { required: true })} />
        </Campo>
        <Campo etiqueta="Motivo" className="sm:col-span-2">
          <Entrada maxLength={200} {...formulario.register('motivo', { required: true })} />
        </Campo>
      </form>
    </Dialogo>
  );
}
