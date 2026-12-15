import { useState } from 'react';
import { useMutacion, enviar } from '@/api/consultas';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto } from '@/componentes/ui/entrada';
import { moneda } from '@/lib/utilidades';
import type { Cita } from '@/tipos/contratos';

interface RespuestaCancelacion {
  mensaje: string;
  adelantoPagado: number;
  adelantoReembolsable: boolean;
}

export function DialogoCancelar({ cita, abierto, alCambiar }: { cita: Cita; abierto: boolean; alCambiar: (abierto: boolean) => void }) {
  const [motivo, setMotivo] = useState('');
  const cancelar = useMutacion(() => enviar.patch<RespuestaCancelacion>(`/citas/${cita.id}/cancelar`, { motivo }), {
    invalidar: [['citas'], ['agenda'], ['pagos']],
    exito: (respuesta) =>
      respuesta.adelantoPagado > 0
        ? respuesta.adelantoReembolsable
          ? `Cita cancelada. Tu adelanto de ${moneda(respuesta.adelantoPagado)} queda a favor para tu próxima visita.`
          : `Cita cancelada fuera de plazo. El adelanto de ${moneda(respuesta.adelantoPagado)} no es reembolsable.`
        : 'Cita cancelada',
    alTerminar: () => alCambiar(false),
  });

  return (
    <Dialogo
      abierto={abierto}
      alCambiar={alCambiar}
      titulo="Cancelar cita"
      ancho="sm"
      pie={
        <Boton variante="peligro" disabled={motivo.trim().length < 3} cargando={cancelar.isPending} onClick={() => cancelar.mutate(undefined)}>
          Cancelar cita
        </Boton>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-texto-suave">
          {cita.dentroDePlazo === false
            ? 'Estás fuera del plazo de cancelación: el adelanto pagado no será devuelto.'
            : `Puedes cancelar sin perder tu adelanto hasta ${cita.horasMinimasCancelacion ?? 3} horas antes.`}
        </p>
        <AreaTexto placeholder="Motivo de la cancelación" value={motivo} maxLength={300} onChange={(evento) => setMotivo(evento.target.value)} />
      </div>
    </Dialogo>
  );
}
