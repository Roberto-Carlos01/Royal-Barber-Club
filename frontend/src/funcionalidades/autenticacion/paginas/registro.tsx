import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { MailCheck, UserPlus } from 'lucide-react';
import { DisenoAutenticacion } from '../diseno-autenticacion';
import { esquemaRegistro, type DatosRegistro } from '../esquemas';
import { IndicadorFortaleza } from '../componentes/indicador-fortaleza';
import { CampoCaptcha } from '../componentes/campo-captcha';
import { Campo } from '@/componentes/comunes/campo';
import { Casilla, Entrada } from '@/componentes/ui/entrada';
import { Boton } from '@/componentes/ui/boton';
import { MensajeError } from '@/componentes/comunes/estados';
import { http } from '@/api/cliente-http';

export default function PaginaRegistro() {
  const [error, setError] = useState<unknown>(null);
  const [registrado, setRegistrado] = useState<string | null>(null);
  const [refrescoCaptcha, setRefrescoCaptcha] = useState(0);
  const formulario = useForm<DatosRegistro>({
    resolver: zodResolver(esquemaRegistro),
    defaultValues: { aceptaTerminos: false, telefono: '', contrasena: '', captchaId: '', captchaRespuesta: '' },
  });
  const errores = formulario.formState.errors;
  const contrasenaActual = formulario.watch('contrasena');
  const captchaRespuesta = formulario.watch('captchaRespuesta');

  const enviarFormulario = formulario.handleSubmit(async ({ confirmacion: _confirmacion, telefono, ...datos }) => {
    setError(null);
    try {
      await http.post('/autenticacion/registro', { ...datos, ...(telefono ? { telefono } : {}) });
      setRegistrado(datos.correo);
    } catch (excepcion) {
      setError(excepcion);
      setRefrescoCaptcha((n) => n + 1);
    }
  });

  if (registrado) {
    return (
      <DisenoAutenticacion titulo="¡Revisa tu correo!" descripcion={`Enviamos un enlace de verificación a ${registrado}.`}>
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-borde bg-superficie p-8 text-center">
          <MailCheck className="size-12 text-acento" />
          <p className="text-sm text-texto-suave">Confirma tu correo para activar tu cuenta y reservar tu primera cita.</p>
          <Boton comoHijo>
            <Link to="/iniciar-sesion">Ir a iniciar sesión</Link>
          </Boton>
        </div>
      </DisenoAutenticacion>
    );
  }

  return (
    <DisenoAutenticacion titulo="Crea tu cuenta" descripcion="Reserva en línea, acumula puntos y revisa tu historial.">
      <form onSubmit={enviarFormulario} className="grid gap-4 sm:grid-cols-2" noValidate>
        {Boolean(error) && (
          <div className="sm:col-span-2">
            <MensajeError error={error} />
          </div>
        )}
        <Campo etiqueta="Nombre completo" error={errores.nombreCompleto?.message} className="sm:col-span-2">
          <Entrada autoComplete="name" {...formulario.register('nombreCompleto')} />
        </Campo>
        <Campo etiqueta="Nombre de usuario" error={errores.nombreUsuario?.message}>
          <Entrada autoComplete="username" {...formulario.register('nombreUsuario')} />
        </Campo>
        <Campo etiqueta="Teléfono (opcional)" error={errores.telefono?.message}>
          <Entrada type="tel" autoComplete="tel" {...formulario.register('telefono')} />
        </Campo>
        <Campo etiqueta="Correo electrónico" error={errores.correo?.message} className="sm:col-span-2">
          <Entrada type="email" autoComplete="email" {...formulario.register('correo')} />
        </Campo>
        <Campo etiqueta="Contraseña" error={errores.contrasena?.message} className="sm:col-span-2">
          <Entrada type="password" autoComplete="new-password" {...formulario.register('contrasena')} />
          <IndicadorFortaleza contrasena={contrasenaActual} />
        </Campo>
        <Campo etiqueta="Confirmar contraseña" error={errores.confirmacion?.message} className="sm:col-span-2">
          <Entrada type="password" autoComplete="new-password" {...formulario.register('confirmacion')} />
        </Campo>
        <div className="sm:col-span-2">
          <CampoCaptcha
            valor={captchaRespuesta}
            refresco={refrescoCaptcha}
            error={errores.captchaRespuesta?.message ?? errores.captchaId?.message}
            alCambiarId={(id) => formulario.setValue('captchaId', id)}
            alCambiarValor={(valor) => formulario.setValue('captchaRespuesta', valor, { shouldValidate: false })}
          />
        </div>
        <label className="flex items-start gap-3 text-sm text-texto-suave sm:col-span-2">
          <Casilla className="mt-0.5" {...formulario.register('aceptaTerminos')} />
          <span>
            Acepto el tratamiento de mis datos personales conforme a la normativa boliviana de protección de datos. Puedo exportarlos o eliminarlos en
            cualquier momento.
            {errores.aceptaTerminos && <span className="block text-xs font-medium text-peligro">{errores.aceptaTerminos.message}</span>}
          </span>
        </label>
        <Boton type="submit" tamano="lg" className="sm:col-span-2" cargando={formulario.formState.isSubmitting}>
          <UserPlus /> Crear cuenta
        </Boton>
        <p className="text-center text-sm text-texto-suave sm:col-span-2">
          ¿Ya tienes cuenta?{' '}
          <Link to="/iniciar-sesion" className="font-semibold text-acento hover:underline">
            Inicia sesión
          </Link>
        </p>
      </form>
    </DisenoAutenticacion>
  );
}
