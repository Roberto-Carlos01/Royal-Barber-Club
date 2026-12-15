import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, Scissors, Trash2, UserX, XCircle } from 'lucide-react';
import { useConsulta, useMutacion, enviar } from '@/api/consultas';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { useSesion } from '@/almacen/sesion.almacen';
import { DialogoReprogramar } from '@/funcionalidades/citas/componentes/dialogo-reprogramar';
import { DialogoCancelar } from '@/funcionalidades/citas/componentes/dialogo-cancelar';
import type { Atencion, Cita, EventoCalendario } from '@/tipos/contratos';
import { hora, moneda } from '@/lib/utilidades';

export function DialogoEvento({ evento, alCerrar }: { evento: EventoCalendario; alCerrar: () => void }) {
  const navegar = useNavigate();
  const esGestion = useSesion((estado) => estado.tieneRol('ADMINISTRADOR', 'ENCARGADO'));
  const esCita = evento.tipo === 'CITA';
  const { data: cita } = useConsulta<Cita>(['citas', evento.id], `/citas/${evento.id}`, undefined, esCita);
  const [reprogramar, setReprogramar] = useState(false);
  const [cancelar, setCancelar] = useState(false);

  const iniciarAtencion = useMutacion(() => enviar.post<Atencion>('/atenciones', { citaId: evento.id, barberoId: evento.barberoId }), {
    exito: 'Atención iniciada',
    invalidar: [['agenda'], ['atenciones']],
    alTerminar: (atencion) => navegar(`/panel/atenciones/${atencion.id}`),
  });
  const noSePresento = useMutacion(() => enviar.patch(`/citas/${evento.id}/no-se-presento`), {
    exito: 'Cita marcada como no presentada',
    invalidar: [['agenda']],
    alTerminar: alCerrar,
  });
  const eliminarBloqueo = useMutacion(() => enviar.eliminar(`/agenda/bloqueos/${evento.id}`), {
    exito: 'Bloqueo eliminado',
    invalidar: [['agenda']],
    alTerminar: alCerrar,
  });

  return (
    <>
      <Dialogo abierto alCambiar={(abierto) => !abierto && alCerrar()} titulo={evento.titulo} descripcion={`${hora(evento.inicio)} – ${hora(evento.fin)}`}>
        {esCita && cita ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <InsigniaEstado estado={cita.estado} />
              <span className="font-mono text-xs text-texto-suave">{cita.codigoReferencia}</span>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-texto-suave">Cliente</dt>
                <dd className="font-semibold">{cita.cliente.nombreCompleto}</dd>
                {cita.cliente.telefono && <dd className="text-xs">{cita.cliente.telefono}</dd>}
              </div>
              <div>
                <dt className="text-texto-suave">Barbero</dt>
                <dd className="font-semibold">{cita.barbero.nombreCompleto}</dd>
              </div>
              <div>
                <dt className="text-texto-suave">Total</dt>
                <dd className="font-semibold">{moneda(cita.precioTotal)}</dd>
              </div>
              <div>
                <dt className="text-texto-suave">Adelanto</dt>
                <dd className="font-semibold">{moneda(cita.montoAdelanto)}</dd>
              </div>
            </dl>
            {cita.detalles && <p className="rounded-lg bg-superficie-2 p-3 text-sm">{cita.detalles}</p>}
            <div className="flex flex-wrap gap-2 border-t border-borde pt-4">
              {cita.estado === 'CONFIRMADA' && (
                <Boton cargando={iniciarAtencion.isPending} onClick={() => iniciarAtencion.mutate(undefined)}>
                  <Scissors /> Iniciar atención
                </Boton>
              )}
              {['PENDIENTE', 'CONFIRMADA'].includes(cita.estado) && esGestion && (
                <>
                  <Boton variante="contorno" onClick={() => setReprogramar(true)}>
                    <CalendarClock /> Reprogramar
                  </Boton>
                  <Boton variante="contorno" onClick={() => setCancelar(true)}>
                    <XCircle /> Cancelar
                  </Boton>
                </>
              )}
              {cita.estado === 'CONFIRMADA' && new Date(cita.inicio) < new Date() && (
                <Boton variante="fantasma" cargando={noSePresento.isPending} onClick={() => noSePresento.mutate(undefined)}>
                  <UserX /> No se presentó
                </Boton>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 text-sm">
            {Object.entries(evento.detalle).map(([clave, valor]) => (
              <p key={clave}>
                <span className="font-semibold first-letter:uppercase">{clave}: </span>
                {Array.isArray(valor) ? valor.join(', ') : String(valor)}
              </p>
            ))}
            {evento.tipo === 'BLOQUEO' && esGestion && (
              <Boton variante="peligro" className="self-start" cargando={eliminarBloqueo.isPending} onClick={() => eliminarBloqueo.mutate(undefined)}>
                <Trash2 /> Quitar bloqueo
              </Boton>
            )}
          </div>
        )}
      </Dialogo>
      {cita && reprogramar && <DialogoReprogramar cita={cita} abierto={reprogramar} alCambiar={setReprogramar} />}
      {cita && cancelar && (
        <DialogoCancelar
          cita={cita}
          abierto={cancelar}
          alCambiar={(abierto) => {
            setCancelar(abierto);
            if (!abierto) {
              alCerrar();
            }
          }}
        />
      )}
    </>
  );
}
