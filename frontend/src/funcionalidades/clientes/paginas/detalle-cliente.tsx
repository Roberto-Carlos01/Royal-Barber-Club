import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Camera, Gift, Pencil, Trash2 } from 'lucide-react';
import { useConsulta, useListado, useMutacion, enviar } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import type { Cliente, EstadoPuntos, HistorialAtencion } from '@/tipos/contratos';
import { Cargando, EstadoVacio, MensajeError } from '@/componentes/comunes/estados';
import { Avatar } from '@/componentes/comunes/avatar';
import { Paginador } from '@/componentes/comunes/paginador';
import { Confirmar } from '@/componentes/comunes/confirmar';
import { Campo } from '@/componentes/comunes/campo';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta } from '@/componentes/ui/tarjeta';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Boton } from '@/componentes/ui/boton';
import { Entrada } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia } from '@/componentes/ui/insignia';
import { Estrellas } from '@/funcionalidades/portal/paginas/historial';
import { fecha, fechaHora, moneda } from '@/lib/utilidades';
import { FormularioCliente } from '../componentes/formulario-cliente';

export default function PaginaDetalleCliente() {
  const { id } = useParams();
  const navegar = useNavigate();
  const esGestion = useSesion((estado) => estado.tieneRol('ADMINISTRADOR', 'ENCARGADO'));
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState(false);
  const [canje, setCanje] = useState(false);
  const [puntosCanje, setPuntosCanje] = useState('');
  const entradaFoto = useRef<HTMLInputElement>(null);
  const { data: cliente, isLoading, error } = useConsulta<Cliente>(['clientes', id], `/clientes/${id}`);
  const { data: historial } = useListado<HistorialAtencion>(['clientes', id, 'historial'], `/clientes/${id}/historial`, { pagina, limite: 10 });
  const { data: puntos } = useConsulta<EstadoPuntos>(['clientes', id, 'puntos'], `/clientes/${id}/puntos`);

  const subirFoto = useMutacion((archivo: File) => enviar.archivo(`/clientes/${id}/foto`, archivo), { exito: 'Foto actualizada', invalidar: [['clientes']] });
  const canjear = useMutacion(() => enviar.post(`/clientes/${id}/puntos/canje`, { puntos: Number(puntosCanje), descripcion: 'Canje manual en recepción' }), {
    exito: 'Puntos canjeados',
    invalidar: [['clientes']],
    alTerminar: () => {
      setCanje(false);
      setPuntosCanje('');
    },
  });
  const eliminar = useMutacion(() => enviar.eliminar(`/clientes/${id}`), {
    exito: 'Cliente eliminado',
    invalidar: [['clientes']],
    alTerminar: () => navegar('/panel/clientes'),
  });

  if (isLoading) {
    return <Cargando />;
  }
  if (error || !cliente) {
    return <MensajeError error={error} />;
  }

  return (
    <>
      <Link to="/panel/clientes" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-texto-suave hover:text-primario">
        <ArrowLeft className="size-4" /> Clientes
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar nombre={cliente.nombreCompleto} foto={cliente.fotoUrl} className="size-16 text-lg" />
            {esGestion && (
              <button
                onClick={() => entradaFoto.current?.click()}
                className="absolute -bottom-1 -right-1 rounded-full bg-primario p-1 text-primario-texto"
                aria-label="Cambiar foto"
              >
                <Camera className="size-3.5" />
              </button>
            )}
            <input
              ref={entradaFoto}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(evento) => evento.target.files?.[0] && subirFoto.mutate(evento.target.files[0])}
            />
          </div>
          <div>
            <h1 className="flex items-center gap-2 font-display text-3xl">
              {cliente.nombreCompleto} {cliente.esFrecuente && <Award className="size-6 text-primario" />}
            </h1>
            <p className="text-sm text-texto-suave">
              CI {cliente.ci ?? '—'} · {cliente.telefono ?? 'sin teléfono'} · {cliente.oficio ?? 'oficio no registrado'}
            </p>
          </div>
        </div>
        {esGestion && (
          <div className="flex gap-2">
            <Boton variante="contorno" onClick={() => setEditando(true)}>
              <Pencil /> Editar
            </Boton>
            <Confirmar
              titulo="Eliminar cliente"
              mensaje="El cliente se ocultará de los listados. Su historial se conserva."
              peligro
              textoConfirmar="Eliminar"
              alConfirmar={() => eliminar.mutateAsync(undefined)}
              disparador={(abrir) => (
                <Boton variante="fantasma" tamano="icono" onClick={abrir} aria-label="Eliminar">
                  <Trash2 />
                </Boton>
              )}
            />
          </div>
        )}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Tarjeta>
          <EncabezadoTarjeta>
            <TituloTarjeta>Historial de servicios</TituloTarjeta>
          </EncabezadoTarjeta>
          {historial?.datos.length === 0 ? (
            <ContenidoTarjeta>
              <EstadoVacio titulo="Sin atenciones registradas" />
            </ContenidoTarjeta>
          ) : (
            <Tabla>
              <thead>
                <tr>
                  <Th>Fecha</Th>
                  <Th>Servicios</Th>
                  <Th>Barbero</Th>
                  <Th>Total</Th>
                  <Th>Valoración</Th>
                </tr>
              </thead>
              <tbody>
                {historial?.datos.map((atencion) => (
                  <Fila key={atencion.id} className="cursor-pointer" onClick={() => navegar(`/panel/atenciones/${atencion.id}`)}>
                    <Td className="whitespace-nowrap">{fechaHora(atencion.fecha)}</Td>
                    <Td>{atencion.servicios.map((servicio) => servicio.nombre).join(', ')}</Td>
                    <Td>{atencion.barbero}</Td>
                    <Td className="font-semibold">{moneda(atencion.total)}</Td>
                    <Td>{atencion.puntuacion ? <Estrellas valor={atencion.puntuacion} tamano="size-3.5" /> : '—'}</Td>
                  </Fila>
                ))}
              </tbody>
            </Tabla>
          )}
          <Paginador meta={historial?.meta} alCambiar={setPagina} />
        </Tarjeta>
        <div className="flex flex-col gap-6">
          <Tarjeta>
            <EncabezadoTarjeta className="flex-row items-center justify-between">
              <TituloTarjeta>Fidelidad</TituloTarjeta>
              {esGestion && (puntos?.saldo ?? 0) > 0 && (
                <Boton tamano="sm" variante="contorno" onClick={() => setCanje(true)}>
                  <Gift /> Canjear
                </Boton>
              )}
            </EncabezadoTarjeta>
            <ContenidoTarjeta>
              <p className="font-cifra text-4xl">{puntos?.saldo ?? 0}</p>
              <p className="text-sm text-texto-suave">puntos · {moneda(puntos?.equivalenteBolivianos)}</p>
              <ul className="mt-4 flex max-h-64 flex-col gap-2 overflow-y-auto">
                {puntos?.movimientos.map((movimiento) => (
                  <li key={movimiento.id} className="flex items-center justify-between text-sm">
                    <span className="text-texto-suave">
                      {fecha(movimiento.creadoEn)} · {movimiento.descripcion}
                    </span>
                    <Insignia tono={movimiento.puntos >= 0 ? 'exito' : 'peligro'}>{movimiento.puntos}</Insignia>
                  </li>
                ))}
              </ul>
            </ContenidoTarjeta>
          </Tarjeta>
          <Tarjeta className="p-5 text-sm">
            <p className="text-xs font-bold text-texto-suave">Datos</p>
            <p className="mt-2">Nacimiento: {fecha(cliente.fechaNacimiento)}</p>
            <p>Barbero preferido: {cliente.barberoPreferido?.nombreCompleto ?? '—'}</p>
            <p>Cuenta web: {cliente.usuario ? `@${cliente.usuario.nombreUsuario}` : 'No registrada'}</p>
            <p>Cliente desde: {fecha(cliente.creadoEn)}</p>
          </Tarjeta>
        </div>
      </div>
      <FormularioCliente cliente={cliente} abierto={editando} alCambiar={setEditando} />
      <Dialogo
        abierto={canje}
        alCambiar={setCanje}
        titulo="Canjear puntos"
        ancho="sm"
        pie={
          <Boton disabled={!Number(puntosCanje)} cargando={canjear.isPending} onClick={() => canjear.mutate(undefined)}>
            Canjear
          </Boton>
        }
      >
        <Campo etiqueta={`Puntos a canjear (máximo ${puntos?.saldo ?? 0})`}>
          <Entrada type="number" min={1} max={puntos?.saldo} value={puntosCanje} onChange={(evento) => setPuntosCanje(evento.target.value)} />
        </Campo>
      </Dialogo>
    </>
  );
}
