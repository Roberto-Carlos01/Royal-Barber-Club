import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useConsulta, useListado, useMutacion, enviar } from '@/api/consultas';
import type { ParametroConfiguracion, Rol, UsuarioSesion } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta, DescripcionTarjeta } from '@/componentes/ui/tarjeta';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Insignia } from '@/componentes/ui/insignia';
import { Pestanas, ListaPestanas, Pestana, ContenidoPestana } from '@/componentes/ui/pestanas';
import { fechaHora } from '@/lib/utilidades';

const GRUPOS: { titulo: string; descripcion: string; claves: string[] }[] = [
  { titulo: 'Reservas', descripcion: 'Adelantos, plazos y agenda', claves: ['porcentajeAdelanto', 'minutosExpiracionReserva', 'horasMinimasCancelacion', 'intervaloAgendaMinutos'] },
  { titulo: 'Comisiones', descripcion: 'Reglas de pago al personal', claves: ['comisionGeneral', 'comisionConProductos', 'comisionVentaProductos'] },
  { titulo: 'Fidelidad', descripcion: 'Acumulación y canje de puntos', claves: ['bolivianosPorPunto', 'valorPuntoBolivianos', 'visitasClienteFrecuente'] },
  { titulo: 'Cuenta para pagos QR', descripcion: 'Datos incluidos en el código QR', claves: ['cuentaQrBanco', 'cuentaQrNumero', 'cuentaQrTitular'] },
];

type UsuarioListado = UsuarioSesion & { activo: boolean; ultimoAcceso: string | null; intentosFallidos?: number; bloqueadoHasta?: string | null };

function PestanaUsuarios() {
  const [filtros, setFiltros] = useState({ pagina: 1, buscar: '', rol: '' });
  const { data } = useListado<UsuarioListado>(['usuarios'], '/usuarios', { ...filtros, limite: 15 });
  const cambiarEstado = useMutacion(({ id, activo }: { id: string; activo: boolean }) => enviar.patch(`/usuarios/${id}/estado`, { activo }), {
    exito: 'Estado de la cuenta actualizado',
    invalidar: [['usuarios']],
  });
  return (
    <Tarjeta>
      <div className="grid gap-3 border-b border-borde p-4 sm:grid-cols-2">
        <Entrada placeholder="Buscar usuario" value={filtros.buscar} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, buscar: evento.target.value })} />
        <Selector value={filtros.rol} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, rol: evento.target.value as Rol | '' })}>
          <option value="">Todos los roles</option>
          <option value="ADMINISTRADOR">Administrador</option>
          <option value="ENCARGADO">Encargado</option>
          <option value="BARBERO">Barbero</option>
          <option value="CLIENTE">Cliente</option>
        </Selector>
      </div>
      <Tabla>
        <thead>
          <tr>
            <Th>Usuario</Th>
            <Th>Rol</Th>
            <Th>Último acceso</Th>
            <Th>Estado</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {data?.datos.map((usuario) => (
            <Fila key={usuario.id}>
              <Td>
                <p className="font-semibold">{usuario.nombreCompleto}</p>
                <p className="text-xs text-texto-suave">
                  @{usuario.nombreUsuario} · {usuario.correo}
                </p>
              </Td>
              <Td>
                <Insignia tono="primario">{usuario.rol}</Insignia>
              </Td>
              <Td className="text-xs">{fechaHora(usuario.ultimoAcceso)}</Td>
              <Td>
                {!usuario.activo ? (
                  <Insignia tono="peligro">Deshabilitado</Insignia>
                ) : usuario.bloqueadoHasta && new Date(usuario.bloqueadoHasta) > new Date() ? (
                  <Insignia tono="aviso">Bloqueo temporal ({usuario.intentosFallidos ?? 3}/3)</Insignia>
                ) : (
                  <Insignia tono="exito">Activo</Insignia>
                )}
              </Td>
              <Td>
                {usuario.rol !== 'ADMINISTRADOR' && (
                  <Boton
                    tamano="sm"
                    variante="contorno"
                    onClick={() =>
                      cambiarEstado.mutate({
                        id: usuario.id,
                        activo: !usuario.activo || Boolean(usuario.bloqueadoHasta && new Date(usuario.bloqueadoHasta) > new Date()),
                      })
                    }
                  >
                    {!usuario.activo ? 'Activar' : usuario.bloqueadoHasta && new Date(usuario.bloqueadoHasta) > new Date() ? 'Desbloquear' : 'Bloquear'}
                  </Boton>
                )}
              </Td>
            </Fila>
          ))}
        </tbody>
      </Tabla>
      <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
    </Tarjeta>
  );
}

export default function PaginaConfiguracion() {
  const { data, isLoading } = useConsulta<ParametroConfiguracion[]>(['configuracion'], '/configuracion');
  const [valores, setValores] = useState<Record<string, string>>({});

  useEffect(() => {
    if (data) {
      setValores(Object.fromEntries(data.map((parametro) => [parametro.clave, parametro.valor])));
    }
  }, [data]);

  const guardar = useMutacion(() => enviar.patch('/configuracion', valores), { exito: 'Configuración guardada', invalidar: [['configuracion']] });

  if (isLoading || !data) {
    return <Cargando />;
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Configuración"
        descripcion="Reglas del negocio y cuentas de acceso."
        acciones={
          <Boton cargando={guardar.isPending} onClick={() => guardar.mutate(undefined)}>
            <Save /> Guardar cambios
          </Boton>
        }
      />
      <Pestanas defaultValue="parametros">
        <ListaPestanas>
          <Pestana value="parametros">Reglas del negocio</Pestana>
          <Pestana value="usuarios">Usuarios</Pestana>
        </ListaPestanas>
        <ContenidoPestana value="parametros">
          <div className="grid gap-6 lg:grid-cols-2">
            {GRUPOS.map((grupo) => (
              <Tarjeta key={grupo.titulo}>
                <EncabezadoTarjeta>
                  <TituloTarjeta>{grupo.titulo}</TituloTarjeta>
                  <DescripcionTarjeta>{grupo.descripcion}</DescripcionTarjeta>
                </EncabezadoTarjeta>
                <ContenidoTarjeta className="flex flex-col gap-4">
                  {grupo.claves.map((clave) => {
                    const parametro = data.find((registro) => registro.clave === clave);
                    return (
                      <label key={clave} className="flex flex-col gap-1.5">
                        <span className="text-sm font-semibold">{parametro?.descripcion ?? clave}</span>
                        <Entrada value={valores[clave] ?? ''} onChange={(evento) => setValores({ ...valores, [clave]: evento.target.value })} />
                      </label>
                    );
                  })}
                </ContenidoTarjeta>
              </Tarjeta>
            ))}
          </div>
        </ContenidoPestana>
        <ContenidoPestana value="usuarios">
          <PestanaUsuarios />
        </ContenidoPestana>
      </Pestanas>
    </>
  );
}
