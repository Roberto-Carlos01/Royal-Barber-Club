import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Camera, Download, Save, Trash2 } from 'lucide-react';
import { useConsulta, useMutacion, enviar } from '@/api/consultas';
import { http } from '@/api/cliente-http';
import type { Cliente } from '@/tipos/contratos';
import { Cargando } from '@/componentes/comunes/estados';
import { Campo } from '@/componentes/comunes/campo';
import { Avatar } from '@/componentes/comunes/avatar';
import { Confirmar } from '@/componentes/comunes/confirmar';
import { Casilla, Entrada, Selector } from '@/componentes/ui/entrada';
import { Boton } from '@/componentes/ui/boton';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta, DescripcionTarjeta } from '@/componentes/ui/tarjeta';
import { FormularioCambioContrasena } from '@/funcionalidades/autenticacion/formulario-cambio-contrasena';
import { useBarberosPublicos } from '../api';
import { useSesion } from '@/almacen/sesion.almacen';
import { descargarArchivo } from '@/lib/utilidades';

interface DatosPerfil {
  nombreCompleto: string;
  ci: string;
  telefono: string;
  oficio: string;
  fechaNacimiento: string;
  barberoPreferidoId: string;
  aceptaPromociones: boolean;
}

export default function PaginaPerfil() {
  const { data: cliente, isLoading } = useConsulta<Cliente>(['perfil'], '/mi/perfil');
  const { data: barberos } = useBarberosPublicos();
  const cerrarSesion = useSesion((estado) => estado.cerrar);
  const navegar = useNavigate();
  const entradaFoto = useRef<HTMLInputElement>(null);
  const formulario = useForm<DatosPerfil>();

  useEffect(() => {
    if (cliente) {
      formulario.reset({
        nombreCompleto: cliente.nombreCompleto,
        ci: cliente.ci ?? '',
        telefono: cliente.telefono ?? '',
        oficio: cliente.oficio ?? '',
        fechaNacimiento: cliente.fechaNacimiento ?? '',
        barberoPreferidoId: cliente.barberoPreferidoId ?? '',
        aceptaPromociones: cliente.aceptaPromociones,
      });
    }
  }, [cliente, formulario]);

  const guardar = useMutacion(
    (datos: DatosPerfil) =>
      enviar.patch('/mi/perfil', Object.fromEntries(Object.entries(datos).filter(([, valor]) => valor !== ''))),
    { exito: 'Perfil actualizado', invalidar: [['perfil']] },
  );
  const subirFoto = useMutacion((archivo: File) => enviar.archivo('/mi/perfil/foto', archivo), { exito: 'Foto actualizada', invalidar: [['perfil']] });
  const eliminarCuenta = useMutacion(() => enviar.eliminar('/mi/cuenta'), {
    exito: 'Tu cuenta fue eliminada',
    alTerminar: () => {
      cerrarSesion();
      navegar('/');
    },
  });

  const exportar = async () => {
    const { data } = await http.get('/mi/datos/exportar');
    descargarArchivo(JSON.stringify(data, null, 2), 'mis-datos-royal-barber.json', 'application/json');
  };

  if (isLoading || !cliente) {
    return <Cargando />;
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10">
      <div className="flex items-center gap-5">
        <div className="relative">
          <Avatar nombre={cliente.nombreCompleto} foto={cliente.fotoUrl} className="size-20 text-xl" />
          <button
            onClick={() => entradaFoto.current?.click()}
            className="absolute -bottom-1 -right-1 rounded-full bg-primario p-1.5 text-primario-texto shadow"
            aria-label="Cambiar foto"
          >
            <Camera className="size-4" />
          </button>
          <input
            ref={entradaFoto}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(evento) => evento.target.files?.[0] && subirFoto.mutate(evento.target.files[0])}
          />
        </div>
        <div>
          <h1 className="font-display text-3xl">{cliente.nombreCompleto}</h1>
          <p className="text-sm text-texto-suave">
            @{cliente.usuario?.nombreUsuario} · {cliente.usuario?.correo}
          </p>
        </div>
      </div>

      <Tarjeta>
        <EncabezadoTarjeta>
          <TituloTarjeta>Datos personales</TituloTarjeta>
        </EncabezadoTarjeta>
        <ContenidoTarjeta>
          <form onSubmit={formulario.handleSubmit((datos) => guardar.mutate(datos))} className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Nombre completo" className="sm:col-span-2">
              <Entrada {...formulario.register('nombreCompleto', { required: true })} />
            </Campo>
            <Campo etiqueta="Carnet de identidad">
              <Entrada {...formulario.register('ci')} />
            </Campo>
            <Campo etiqueta="Teléfono">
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
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Casilla {...formulario.register('aceptaPromociones')} /> Quiero recibir promociones y novedades
            </label>
            <div className="sm:col-span-2">
              <Boton type="submit" cargando={guardar.isPending}>
                <Save /> Guardar cambios
              </Boton>
            </div>
          </form>
        </ContenidoTarjeta>
      </Tarjeta>

      <Tarjeta>
        <EncabezadoTarjeta>
          <TituloTarjeta>Seguridad</TituloTarjeta>
        </EncabezadoTarjeta>
        <ContenidoTarjeta>
          <FormularioCambioContrasena />
        </ContenidoTarjeta>
      </Tarjeta>

      <Tarjeta className="border-peligro/30">
        <EncabezadoTarjeta>
          <TituloTarjeta>Mis datos personales</TituloTarjeta>
          <DescripcionTarjeta>Ejerce tus derechos de acceso y supresión de datos.</DescripcionTarjeta>
        </EncabezadoTarjeta>
        <ContenidoTarjeta className="flex flex-wrap gap-2">
          <Boton variante="contorno" onClick={exportar}>
            <Download /> Descargar mis datos
          </Boton>
          <Confirmar
            titulo="Eliminar mi cuenta"
            mensaje="Se anonimizarán tus datos personales y no podrás volver a iniciar sesión. El historial de servicios se conservará de forma anónima."
            textoConfirmar="Eliminar definitivamente"
            peligro
            alConfirmar={() => eliminarCuenta.mutateAsync(undefined)}
            disparador={(abrir) => (
              <Boton variante="peligro" onClick={abrir}>
                <Trash2 /> Eliminar mi cuenta
              </Boton>
            )}
          />
        </ContenidoTarjeta>
      </Tarjeta>
    </div>
  );
}
