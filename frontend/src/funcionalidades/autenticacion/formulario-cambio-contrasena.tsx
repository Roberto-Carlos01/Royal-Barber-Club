import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import { esquemaCambioContrasena, type DatosCambioContrasena } from './esquemas';
import { IndicadorFortaleza } from './componentes/indicador-fortaleza';
import { useMutacion, enviar } from '@/api/consultas';
import { Campo } from '@/componentes/comunes/campo';
import { Entrada } from '@/componentes/ui/entrada';
import { Boton } from '@/componentes/ui/boton';

export function FormularioCambioContrasena() {
  const formulario = useForm<DatosCambioContrasena>({
    resolver: zodResolver(esquemaCambioContrasena),
    defaultValues: { contrasenaActual: '', nuevaContrasena: '', confirmacion: '' },
  });
  const cambiar = useMutacion(
    (datos: DatosCambioContrasena) =>
      enviar.post('/autenticacion/cambiar-contrasena', { contrasenaActual: datos.contrasenaActual, nuevaContrasena: datos.nuevaContrasena }),
    { exito: 'Contraseña actualizada', alTerminar: () => formulario.reset() },
  );
  const errores = formulario.formState.errors;
  const nuevaContrasena = formulario.watch('nuevaContrasena');

  return (
    <form onSubmit={formulario.handleSubmit((datos) => cambiar.mutate(datos))} className="grid gap-4 sm:grid-cols-3" noValidate>
      <Campo etiqueta="Contraseña actual" error={errores.contrasenaActual?.message}>
        <Entrada type="password" autoComplete="current-password" {...formulario.register('contrasenaActual')} />
      </Campo>
      <Campo etiqueta="Nueva contraseña" error={errores.nuevaContrasena?.message}>
        <Entrada type="password" autoComplete="new-password" {...formulario.register('nuevaContrasena')} />
      </Campo>
      <Campo etiqueta="Confirmar" error={errores.confirmacion?.message}>
        <Entrada type="password" autoComplete="new-password" {...formulario.register('confirmacion')} />
      </Campo>
      {nuevaContrasena && (
        <div className="sm:col-span-3">
          <IndicadorFortaleza contrasena={nuevaContrasena} />
        </div>
      )}
      <div className="sm:col-span-3">
        <Boton type="submit" variante="secundario" cargando={cambiar.isPending}>
          <KeyRound /> Cambiar contraseña
        </Boton>
      </div>
    </form>
  );
}
