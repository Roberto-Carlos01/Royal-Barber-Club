import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { DisenoAutenticacion } from '../diseno-autenticacion';
import { esquemaInicioSesion, type DatosInicioSesion } from '../esquemas';
import { Campo } from '@/componentes/comunes/campo';
import { Entrada } from '@/componentes/ui/entrada';
import { Boton } from '@/componentes/ui/boton';
import { MensajeError } from '@/componentes/comunes/estados';
import { http } from '@/api/cliente-http';
import { useSesion, esPersonal } from '@/almacen/sesion.almacen';
import type { RespuestaSesion } from '@/tipos/contratos';

export default function PaginaIniciarSesion() {
  const iniciar = useSesion((estado) => estado.iniciar);
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const [error, setError] = useState<unknown>(null);
  const formulario = useForm<DatosInicioSesion>({ resolver: zodResolver(esquemaInicioSesion) });

  const enviarFormulario = formulario.handleSubmit(async (datos) => {
    setError(null);
    try {
      const { data } = await http.post<RespuestaSesion>('/autenticacion/iniciar-sesion', datos);
      iniciar(data.tokenAcceso, data.usuario);
      const destino = (ubicacion.state as { desde?: string } | null)?.desde;
      navegar(destino ?? (esPersonal(data.usuario.rol) ? '/panel' : '/'), { replace: true });
    } catch (excepcion) {
      setError(excepcion);
    }
  });

  return (
    <DisenoAutenticacion titulo="Bienvenido de nuevo" descripcion="Ingresa con tu correo o nombre de usuario.">
      <form onSubmit={enviarFormulario} className="flex flex-col gap-4" noValidate>
        {Boolean(error) && <MensajeError error={error} />}
        <Campo etiqueta="Correo o usuario" error={formulario.formState.errors.identificador?.message}>
          <Entrada autoComplete="username" autoFocus {...formulario.register('identificador')} />
        </Campo>
        <Campo etiqueta="Contraseña" error={formulario.formState.errors.contrasena?.message}>
          <Entrada type="password" autoComplete="current-password" {...formulario.register('contrasena')} />
        </Campo>
        <div className="flex justify-end">
          <Link to="/olvide-contrasena" className="text-sm font-semibold text-primario hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <Boton type="submit" tamano="lg" cargando={formulario.formState.isSubmitting}>
          <LogIn /> Ingresar
        </Boton>
        <p className="text-center text-sm text-texto-suave">
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="font-semibold text-primario hover:underline">
            Regístrate
          </Link>
        </p>
      </form>
    </DisenoAutenticacion>
  );
}
