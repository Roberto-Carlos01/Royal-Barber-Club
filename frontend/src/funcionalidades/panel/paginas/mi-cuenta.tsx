import { useSesion } from '@/almacen/sesion.almacen';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta } from '@/componentes/ui/tarjeta';
import { Avatar } from '@/componentes/comunes/avatar';
import { FormularioCambioContrasena } from '@/funcionalidades/autenticacion/formulario-cambio-contrasena';

export default function PaginaMiCuenta() {
  const usuario = useSesion((estado) => estado.usuario);
  if (!usuario) {
    return null;
  }
  return (
    <>
      <EncabezadoPagina titulo="Mi cuenta" />
      <div className="flex flex-col gap-6">
        <Tarjeta className="flex items-center gap-4 p-5">
          <Avatar nombre={usuario.nombreCompleto} className="size-14 text-lg" />
          <div>
            <p className="font-titulo text-base">{usuario.nombreCompleto}</p>
            <p className="text-sm text-texto-suave">
              @{usuario.nombreUsuario} · {usuario.correo}
            </p>
          </div>
        </Tarjeta>
        <Tarjeta>
          <EncabezadoTarjeta>
            <TituloTarjeta>Cambiar contraseña</TituloTarjeta>
          </EncabezadoTarjeta>
          <ContenidoTarjeta>
            <FormularioCambioContrasena />
          </ContenidoTarjeta>
        </Tarjeta>
      </div>
    </>
  );
}
