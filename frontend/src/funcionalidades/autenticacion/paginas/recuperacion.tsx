import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Mail, XCircle } from 'lucide-react';
import { DisenoAutenticacion } from '../diseno-autenticacion';
import { esquemaCorreo, esquemaRestablecer, type DatosCorreo, type DatosRestablecer } from '../esquemas';
import { IndicadorFortaleza } from '../componentes/indicador-fortaleza';
import { Campo } from '@/componentes/comunes/campo';
import { Entrada } from '@/componentes/ui/entrada';
import { Boton } from '@/componentes/ui/boton';
import { Cargando, MensajeError } from '@/componentes/comunes/estados';
import { http, mensajeError } from '@/api/cliente-http';

function Resultado({ exito, mensaje }: { exito: boolean; mensaje: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-borde bg-superficie p-8 text-center">
      {exito ? <CheckCircle2 className="size-12 text-exito" /> : <XCircle className="size-12 text-peligro" />}
      <p className="text-sm">{mensaje}</p>
      <Boton comoHijo>
        <Link to="/iniciar-sesion">Ir a iniciar sesión</Link>
      </Boton>
    </div>
  );
}

export function PaginaOlvideContrasena() {
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const formulario = useForm<DatosCorreo>({ resolver: zodResolver(esquemaCorreo) });

  const enviarFormulario = formulario.handleSubmit(async (datos) => {
    setError(null);
    try {
      const { data } = await http.post<{ mensaje: string }>('/autenticacion/olvide-contrasena', datos);
      setMensaje(data.mensaje);
    } catch (excepcion) {
      setError(excepcion);
    }
  });

  return (
    <DisenoAutenticacion titulo="Recupera tu contraseña" descripcion="Te enviaremos un enlace para crear una nueva contraseña.">
      {mensaje ? (
        <Resultado exito mensaje={mensaje} />
      ) : (
        <form onSubmit={enviarFormulario} className="flex flex-col gap-4" noValidate>
          {Boolean(error) && <MensajeError error={error} />}
          <Campo etiqueta="Correo electrónico" error={formulario.formState.errors.correo?.message}>
            <Entrada type="email" autoFocus {...formulario.register('correo')} />
          </Campo>
          <Boton type="submit" tamano="lg" cargando={formulario.formState.isSubmitting}>
            <Mail /> Enviar enlace
          </Boton>
          <Link to="/iniciar-sesion" className="text-center text-sm font-semibold text-primario hover:underline">
            Volver a iniciar sesión
          </Link>
        </form>
      )}
    </DisenoAutenticacion>
  );
}

export function PaginaRestablecerContrasena() {
  const [parametros] = useSearchParams();
  const token = parametros.get('token') ?? '';
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const formulario = useForm<DatosRestablecer>({ resolver: zodResolver(esquemaRestablecer), defaultValues: { nuevaContrasena: '', confirmacion: '' } });
  const nuevaContrasena = formulario.watch('nuevaContrasena');

  const enviarFormulario = formulario.handleSubmit(async (datos) => {
    setError(null);
    try {
      const { data } = await http.post<{ mensaje: string }>('/autenticacion/restablecer-contrasena', {
        token,
        nuevaContrasena: datos.nuevaContrasena,
      });
      setMensaje(data.mensaje);
    } catch (excepcion) {
      setError(excepcion);
    }
  });

  return (
    <DisenoAutenticacion titulo="Nueva contraseña" descripcion="Elige una contraseña segura con letras y números.">
      {mensaje ? (
        <Resultado exito mensaje={mensaje} />
      ) : (
        <form onSubmit={enviarFormulario} className="flex flex-col gap-4" noValidate>
          {!token && <MensajeError error={new Error('El enlace no contiene un token válido')} />}
          {Boolean(error) && <MensajeError error={error} />}
          <Campo etiqueta="Nueva contraseña" error={formulario.formState.errors.nuevaContrasena?.message}>
            <Entrada type="password" autoComplete="new-password" {...formulario.register('nuevaContrasena')} />
            <IndicadorFortaleza contrasena={nuevaContrasena} />
          </Campo>
          <Campo etiqueta="Confirmar contraseña" error={formulario.formState.errors.confirmacion?.message}>
            <Entrada type="password" autoComplete="new-password" {...formulario.register('confirmacion')} />
          </Campo>
          <Boton type="submit" tamano="lg" disabled={!token} cargando={formulario.formState.isSubmitting}>
            Guardar contraseña
          </Boton>
        </form>
      )}
    </DisenoAutenticacion>
  );
}

export function PaginaVerificarCorreo() {
  const [parametros] = useSearchParams();
  const token = parametros.get('token') ?? '';
  const [estado, setEstado] = useState<{ exito: boolean; mensaje: string } | null>(null);
  const enviado = useRef(false);

  useEffect(() => {
    if (enviado.current) {
      return;
    }
    enviado.current = true;
    http
      .post<{ mensaje: string }>('/autenticacion/verificar-correo', { token })
      .then(({ data }) => setEstado({ exito: true, mensaje: data.mensaje }))
      .catch((error) => setEstado({ exito: false, mensaje: mensajeError(error) }));
  }, [token]);

  return (
    <DisenoAutenticacion titulo="Verificación de correo" descripcion="Estamos confirmando tu dirección de correo.">
      {estado ? <Resultado exito={estado.exito} mensaje={estado.mensaje} /> : <Cargando texto="Verificando…" />}
    </DisenoAutenticacion>
  );
}
