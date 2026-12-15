import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutacion, useSucursales, enviar } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Campo } from '@/componentes/comunes/campo';
import type { Empleado } from '@/tipos/contratos';

const base = {
  nombreCompleto: z.string().min(3, 'Nombre muy corto'),
  ci: z.string().min(4, 'CI requerido').max(20),
  telefono: z.string().regex(/^[0-9+ ]{7,20}$/, 'Teléfono inválido'),
  direccion: z.string().max(200).optional(),
  fechaNacimiento: z.string().optional(),
  sucursalId: z.string().uuid('Seleccione una sucursal'),
  cargo: z.enum(['ENCARGADO', 'BARBERO']),
  tipoHorario: z.enum(['COMPLETO', 'MEDIO_TIEMPO', 'FINES_SEMANA']),
  correo: z.string().email('Correo inválido'),
};

const esquemaNuevo = z.object({
  ...base,
  nombreUsuario: z.string().regex(/^[a-zA-Z0-9_.]{4,50}$/, 'De 4 a 50 caracteres alfanuméricos'),
  contrasena: z.string().regex(/^(?=.*[A-Za-z])(?=.*[0-9]).{8,64}$/, 'Mínimo 8 caracteres con letras y números'),
});
const esquemaEdicion = z.object(base);

type Datos = z.infer<typeof esquemaNuevo>;

export function FormularioEmpleado({ empleado, abierto, alCambiar }: { empleado?: Empleado; abierto: boolean; alCambiar: (abierto: boolean) => void }) {
  const usuario = useSesion((estado) => estado.usuario);
  const { data: sucursales } = useSucursales();
  const esAdmin = usuario?.rol === 'ADMINISTRADOR';
  const formulario = useForm<Datos>({
    resolver: zodResolver(empleado ? (esquemaEdicion as unknown as typeof esquemaNuevo) : esquemaNuevo),
    values: {
      nombreCompleto: empleado?.nombreCompleto ?? '',
      ci: empleado?.ci ?? '',
      telefono: empleado?.telefono ?? '',
      direccion: empleado?.direccion ?? '',
      fechaNacimiento: empleado?.fechaNacimiento ?? '',
      sucursalId: empleado?.sucursalId ?? usuario?.sucursalId ?? '',
      cargo: empleado?.cargo ?? 'BARBERO',
      tipoHorario: empleado?.tipoHorario ?? 'COMPLETO',
      correo: empleado?.usuario?.correo ?? '',
      nombreUsuario: '',
      contrasena: '',
    },
  });
  const guardar = useMutacion(
    (datos: Datos) => {
      const limpio = Object.fromEntries(Object.entries(datos).filter(([, valor]) => valor !== ''));
      if (empleado) {
        const { nombreUsuario: _usuario, contrasena: _contrasena, ...edicion } = limpio;
        return enviar.patch(`/empleados/${empleado.id}`, edicion);
      }
      return enviar.post('/empleados', limpio);
    },
    { exito: empleado ? 'Empleado actualizado' : 'Empleado registrado', invalidar: [['empleados'], ['barberos']], alTerminar: () => alCambiar(false) },
  );
  const errores = formulario.formState.errors;

  return (
    <Dialogo
      abierto={abierto}
      alCambiar={alCambiar}
      titulo={empleado ? 'Editar empleado' : 'Nuevo empleado'}
      ancho="lg"
      pie={
        <Boton cargando={guardar.isPending} onClick={formulario.handleSubmit((datos) => guardar.mutate(datos))}>
          Guardar
        </Boton>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre completo" error={errores.nombreCompleto?.message} className="sm:col-span-2">
          <Entrada {...formulario.register('nombreCompleto')} />
        </Campo>
        <Campo etiqueta="CI" error={errores.ci?.message}>
          <Entrada {...formulario.register('ci')} />
        </Campo>
        <Campo etiqueta="Teléfono" error={errores.telefono?.message}>
          <Entrada type="tel" {...formulario.register('telefono')} />
        </Campo>
        <Campo etiqueta="Dirección" className="sm:col-span-2">
          <Entrada {...formulario.register('direccion')} />
        </Campo>
        <Campo etiqueta="Fecha de nacimiento">
          <Entrada type="date" {...formulario.register('fechaNacimiento')} />
        </Campo>
        <Campo etiqueta="Sucursal" error={errores.sucursalId?.message}>
          <Selector {...formulario.register('sucursalId')} disabled={!esAdmin}>
            <option value="">Seleccione</option>
            {sucursales?.map((sucursal) => (
              <option key={sucursal.id} value={sucursal.id}>
                {sucursal.nombre}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo etiqueta="Cargo">
          <Selector {...formulario.register('cargo')} disabled={!esAdmin}>
            <option value="BARBERO">Barbero</option>
            <option value="ENCARGADO">Encargado</option>
          </Selector>
        </Campo>
        <Campo etiqueta="Tipo de horario">
          <Selector {...formulario.register('tipoHorario')}>
            <option value="COMPLETO">Jornada completa</option>
            <option value="MEDIO_TIEMPO">Medio tiempo</option>
            <option value="FINES_SEMANA">Fines de semana</option>
          </Selector>
        </Campo>
        <Campo etiqueta="Correo de acceso" error={errores.correo?.message} className="sm:col-span-2">
          <Entrada type="email" {...formulario.register('correo')} />
        </Campo>
        {!empleado && (
          <>
            <Campo etiqueta="Nombre de usuario" error={errores.nombreUsuario?.message}>
              <Entrada {...formulario.register('nombreUsuario')} />
            </Campo>
            <Campo etiqueta="Contraseña inicial" error={errores.contrasena?.message}>
              <Entrada type="password" autoComplete="new-password" {...formulario.register('contrasena')} />
            </Campo>
          </>
        )}
      </form>
    </Dialogo>
  );
}
