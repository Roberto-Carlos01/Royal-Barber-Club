import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutacion, enviar } from '@/api/consultas';
import { useBarberosPublicos } from '@/funcionalidades/portal/api';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Campo } from '@/componentes/comunes/campo';
import type { Cliente } from '@/tipos/contratos';

const esquema = z.object({
  nombreCompleto: z.string().min(3, 'Nombre muy corto').max(150),
  ci: z.string().max(20).optional(),
  telefono: z.string().regex(/^[0-9+ ]{7,20}$/, 'Teléfono inválido').or(z.literal('')).optional(),
  oficio: z.string().max(100).optional(),
  fechaNacimiento: z.string().optional(),
  barberoPreferidoId: z.string().optional(),
});

type Datos = z.infer<typeof esquema>;

export function FormularioCliente({ cliente, abierto, alCambiar }: { cliente?: Cliente | null; abierto: boolean; alCambiar: (abierto: boolean) => void }) {
  const { data: barberos } = useBarberosPublicos();
  const formulario = useForm<Datos>({
    resolver: zodResolver(esquema),
    values: {
      nombreCompleto: cliente?.nombreCompleto ?? '',
      ci: cliente?.ci ?? '',
      telefono: cliente?.telefono ?? '',
      oficio: cliente?.oficio ?? '',
      fechaNacimiento: cliente?.fechaNacimiento ?? '',
      barberoPreferidoId: cliente?.barberoPreferidoId ?? '',
    },
  });
  const guardar = useMutacion(
    (datos: Datos) => {
      const cuerpo = Object.fromEntries(Object.entries(datos).filter(([, valor]) => valor !== '' && valor !== undefined));
      return cliente ? enviar.patch(`/clientes/${cliente.id}`, cuerpo) : enviar.post('/clientes', cuerpo);
    },
    {
      exito: cliente ? 'Cliente actualizado' : 'Cliente registrado',
      invalidar: [['clientes']],
      alTerminar: () => {
        alCambiar(false);
        formulario.reset();
      },
    },
  );
  const errores = formulario.formState.errors;

  return (
    <Dialogo
      abierto={abierto}
      alCambiar={alCambiar}
      titulo={cliente ? 'Editar cliente' : 'Nuevo cliente'}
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
        <Campo etiqueta="Oficio">
          <Entrada {...formulario.register('oficio')} />
        </Campo>
        <Campo etiqueta="Fecha de nacimiento">
          <Entrada type="date" {...formulario.register('fechaNacimiento')} />
        </Campo>
        <Campo etiqueta="Barbero preferido" className="sm:col-span-2">
          <Selector {...formulario.register('barberoPreferidoId')}>
            <option value="">Sin preferencia</option>
            {barberos?.map((barbero) => (
              <option key={barbero.id} value={barbero.id}>
                {barbero.nombreCompleto}
              </option>
            ))}
          </Selector>
        </Campo>
      </form>
    </Dialogo>
  );
}
