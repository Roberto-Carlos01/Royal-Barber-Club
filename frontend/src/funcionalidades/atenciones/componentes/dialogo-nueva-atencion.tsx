import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { CloudOff, Scissors } from 'lucide-react';
import { useMutacion, enviar } from '@/api/consultas';
import { useBarberosPublicos } from '@/funcionalidades/portal/api';
import { useSesion } from '@/almacen/sesion.almacen';
import { encolar } from '@/offline/cola-sincronizacion';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto, Entrada, Selector } from '@/componentes/ui/entrada';
import { Pestanas, ListaPestanas, Pestana, ContenidoPestana } from '@/componentes/ui/pestanas';
import { Campo } from '@/componentes/comunes/campo';
import { BuscadorCliente } from '@/funcionalidades/clientes/componentes/buscador-cliente';
import { SelectorServicios } from './selector-servicios';
import { useCatalogoOffline } from '../use-catalogo-offline';
import type { Atencion, Cliente, MetodoPago } from '@/tipos/contratos';

interface Propiedades {
  abierto: boolean;
  alCambiar: (abierto: boolean) => void;
  sucursalId?: string;
}

export function DialogoNuevaAtencion({ abierto, alCambiar, sucursalId }: Propiedades) {
  const navegar = useNavigate();
  const usuario = useSesion((estado) => estado.usuario);
  const esGestion = usuario?.rol === 'ADMINISTRADOR' || usuario?.rol === 'ENCARGADO';
  const { servicios, combos } = useCatalogoOffline();
  const { data: barberos } = useBarberosPublicos(sucursalId);
  const [tipoCliente, setTipoCliente] = useState('registrado');
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [nombreLibre, setNombreLibre] = useState('');
  const [barberoId, setBarberoId] = useState(usuario?.empleadoId ?? '');
  const [serviciosIds, setServiciosIds] = useState<string[]>([]);
  const [combosIds, setCombosIds] = useState<string[]>([]);
  const [detalles, setDetalles] = useState('');
  const [metodoOffline, setMetodoOffline] = useState<MetodoPago>('EFECTIVO');
  const sinConexion = !navigator.onLine;

  const reiniciar = () => {
    setCliente(null);
    setNombreLibre('');
    setServiciosIds([]);
    setCombosIds([]);
    setDetalles('');
  };

  const datos = () => ({
    ...(tipoCliente === 'registrado' && cliente ? { clienteId: cliente.id } : { nombreClienteLibre: nombreLibre.trim() }),
    ...(esGestion && barberoId ? { barberoId } : {}),
    serviciosIds,
    combosIds,
    ...(detalles ? { detalles } : {}),
  });

  const crear = useMutacion(() => enviar.post<Atencion>('/atenciones', { ...datos(), idLocal: crypto.randomUUID() }), {
    exito: 'Atención iniciada',
    invalidar: [['atenciones']],
    alTerminar: (atencion) => {
      alCambiar(false);
      reiniciar();
      navegar(`/panel/atenciones/${atencion.id}`);
    },
  });

  const guardarSinConexion = async () => {
    await encolar(
      'ATENCION',
      { ...datos(), cobro: { metodo: metodoOffline } },
      `Atención a ${cliente?.nombreCompleto ?? nombreLibre} (${serviciosIds.length + combosIds.length} servicios)`,
    );
    toast.success('Guardado sin conexión. Se sincronizará automáticamente al volver la red.');
    alCambiar(false);
    reiniciar();
  };

  const clienteValido = tipoCliente === 'registrado' ? Boolean(cliente) : nombreLibre.trim().length >= 2;
  const valido = clienteValido && serviciosIds.length + combosIds.length > 0 && (!esGestion || Boolean(barberoId));

  return (
    <Dialogo
      abierto={abierto}
      alCambiar={alCambiar}
      titulo="Nueva atención"
      descripcion="Registra un servicio sin cita previa (walk-in)."
      ancho="lg"
      pie={
        sinConexion ? (
          <Boton disabled={!valido} onClick={guardarSinConexion}>
            <CloudOff /> Guardar y cobrar sin conexión
          </Boton>
        ) : (
          <Boton disabled={!valido} cargando={crear.isPending} onClick={() => crear.mutate(undefined)}>
            <Scissors /> Iniciar atención
          </Boton>
        )
      }
    >
      <div className="flex flex-col gap-5">
        {sinConexion && (
          <p className="flex items-center gap-2 rounded-lg bg-aviso/15 p-3 text-sm text-aviso">
            <CloudOff className="size-4" /> Sin conexión: la atención se registrará como cobrada y se sincronizará luego.
          </p>
        )}
        <Pestanas value={tipoCliente} onValueChange={setTipoCliente}>
          <ListaPestanas>
            <Pestana value="registrado" disabled={sinConexion}>
              Cliente registrado
            </Pestana>
            <Pestana value="libre">Sin registro</Pestana>
          </ListaPestanas>
          <ContenidoPestana value="registrado">
            <BuscadorCliente seleccionado={cliente} alSeleccionar={setCliente} />
          </ContenidoPestana>
          <ContenidoPestana value="libre">
            <Entrada placeholder="Nombre del cliente" value={nombreLibre} onChange={(evento) => setNombreLibre(evento.target.value)} />
          </ContenidoPestana>
        </Pestanas>
        {esGestion && (
          <Campo etiqueta="Barbero">
            <Selector value={barberoId} onChange={(evento) => setBarberoId(evento.target.value)}>
              <option value="">Seleccione</option>
              {barberos?.map((barbero) => (
                <option key={barbero.id} value={barbero.id}>
                  {barbero.nombreCompleto}
                </option>
              ))}
            </Selector>
          </Campo>
        )}
        <Campo etiqueta="Servicios">
          <SelectorServicios
            servicios={servicios}
            combos={combos}
            serviciosIds={serviciosIds}
            combosIds={combosIds}
            alCambiar={(nuevosServicios, nuevosCombos) => {
              setServiciosIds(nuevosServicios);
              setCombosIds(nuevosCombos);
            }}
          />
        </Campo>
        <Campo etiqueta="Detalles">
          <AreaTexto value={detalles} maxLength={1000} onChange={(evento) => setDetalles(evento.target.value)} placeholder="Tipo de corte, observaciones…" />
        </Campo>
        {sinConexion && (
          <Campo etiqueta="Método de pago">
            <Selector value={metodoOffline} onChange={(evento) => setMetodoOffline(evento.target.value as MetodoPago)}>
              <option value="EFECTIVO">Efectivo</option>
              <option value="QR">QR</option>
            </Selector>
          </Campo>
        )}
      </div>
    </Dialogo>
  );
}
