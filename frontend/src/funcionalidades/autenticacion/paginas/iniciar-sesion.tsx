import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Clock, LogIn } from 'lucide-react';
import { DisenoAutenticacion } from '../diseno-autenticacion';
import { esquemaInicioSesion, type DatosInicioSesion } from '../esquemas';
import { CampoCaptcha } from '../componentes/campo-captcha';
import { Campo } from '@/componentes/comunes/campo';
import { Entrada } from '@/componentes/ui/entrada';
import { Boton } from '@/componentes/ui/boton';
import { MensajeError } from '@/componentes/comunes/estados';
import { http } from '@/api/cliente-http';
import { useSesion, esPersonal } from '@/almacen/sesion.almacen';
import type { ErrorApi, RespuestaSesion } from '@/tipos/contratos';

function formatoReloj(segundos: number) {
  const min = Math.floor(segundos / 60);
  const seg = segundos % 60;
  return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
}

export default function PaginaIniciarSesion() {
  const iniciar = useSesion((estado) => estado.iniciar);
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const [error, setError] = useState<unknown>(null);
  const [refrescoCaptcha, setRefrescoCaptcha] = useState(0);
  const [segundosBloqueo, setSegundosBloqueo] = useState(0);

  const formulario = useForm<DatosInicioSesion>({
    resolver: zodResolver(esquemaInicioSesion),
    defaultValues: { identificador: '', contrasena: '', captchaId: '', captchaRespuesta: '' },
  });
  const captchaRespuesta = formulario.watch('captchaRespuesta');

  useEffect(() => {
    if (segundosBloqueo <= 0) {
      return;
    }
    const temporizador = window.setInterval(() => {
      setSegundosBloqueo((actual) => (actual <= 1 ? 0 : actual - 1));
    }, 1000);
    return () => window.clearInterval(temporizador);
  }, [segundosBloqueo]);

  const enviarFormulario = formulario.handleSubmit(async (datos) => {
    if (segundosBloqueo > 0) {
      return;
    }
    setError(null);
    try {
      const { data } = await http.post<RespuestaSesion>('/autenticacion/iniciar-sesion', datos);
      iniciar(data.tokenAcceso, data.usuario);
      const destino = (ubicacion.state as { desde?: string } | null)?.desde;
      navegar(destino ?? (esPersonal(data.usuario.rol) ? '/panel' : '/'), { replace: true });
    } catch (excepcion) {
      setError(excepcion);
      setRefrescoCaptcha((n) => n + 1);
      if (axios.isAxiosError(excepcion)) {
        const cuerpo = excepcion.response?.data as ErrorApi | undefined;
        if (cuerpo?.detalles?.segundosRestantes) {
          setSegundosBloqueo(cuerpo.detalles.segundosRestantes);
        }
      }
    }
  });

  return (
    <DisenoAutenticacion titulo="Bienvenido de nuevo" descripcion="Ingresa con tu correo o nombre de usuario.">
      <form onSubmit={enviarFormulario} className="flex flex-col gap-4" noValidate>
        {Boolean(error) && <MensajeError error={error} />}
        {segundosBloqueo > 0 && (
          <div className="flex items-center gap-2.5 rounded-xl border border-aviso/40 bg-aviso/10 px-4 py-3 text-sm font-medium text-aviso">
            <Clock className="size-4 shrink-0" />
            <span>
              Cuenta bloqueada temporalmente. Podrás reintentar en <strong className="font-cifra">{formatoReloj(segundosBloqueo)}</strong>
            </span>
          </div>
        )}
        <Campo etiqueta="Correo o usuario" error={formulario.formState.errors.identificador?.message}>
          <Entrada autoComplete="username" autoFocus {...formulario.register('identificador')} />
        </Campo>
        <Campo etiqueta="Contraseña" error={formulario.formState.errors.contrasena?.message}>
          <Entrada type="password" autoComplete="current-password" {...formulario.register('contrasena')} />
        </Campo>
        <CampoCaptcha
          valor={captchaRespuesta}
          refresco={refrescoCaptcha}
          error={formulario.formState.errors.captchaRespuesta?.message ?? formulario.formState.errors.captchaId?.message}
          alCambiarId={(id) => formulario.setValue('captchaId', id)}
          alCambiarValor={(valor) => formulario.setValue('captchaRespuesta', valor, { shouldValidate: false })}
        />
        <div className="flex justify-end">
          <Link to="/olvide-contrasena" className="text-sm font-semibold text-acento hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <Boton type="submit" tamano="lg" disabled={segundosBloqueo > 0} cargando={formulario.formState.isSubmitting}>
          <LogIn /> Ingresar
        </Boton>
        <p className="text-center text-sm text-texto-suave">
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="font-semibold text-acento hover:underline">
            Regístrate
          </Link>
        </p>
      </form>
    </DisenoAutenticacion>
  );
}
