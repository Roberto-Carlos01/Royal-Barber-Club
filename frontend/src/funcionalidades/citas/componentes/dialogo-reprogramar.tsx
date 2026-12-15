import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { http, limpiarParametros } from '@/api/cliente-http';
import { useMutacion, enviar } from '@/api/consultas';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { Entrada } from '@/componentes/ui/entrada';
import { Campo } from '@/componentes/comunes/campo';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { cn, dayjs } from '@/lib/utilidades';
import type { Cita, RespuestaDisponibilidad } from '@/tipos/contratos';

export function DialogoReprogramar({ cita, abierto, alCambiar }: { cita: Cita; abierto: boolean; alCambiar: (abierto: boolean) => void }) {
  const [fechaElegida, setFechaElegida] = useState(dayjs(cita.inicio).format('YYYY-MM-DD'));
  const [horaElegida, setHoraElegida] = useState('');
  const serviciosIds = cita.detallesServicio.filter((d) => d.servicioId).map((d) => d.servicioId).join(',');
  const combosIds = cita.detallesServicio.filter((d) => d.comboId).map((d) => d.comboId).join(',');

  const disponibilidad = useQuery({
    queryKey: ['disponibilidad', 'reprogramar', cita.id, fechaElegida],
    queryFn: async () =>
      (
        await http.get<RespuestaDisponibilidad>('/agenda/disponibilidad', {
          params: limpiarParametros({ sucursalId: cita.sucursalId, fecha: fechaElegida, serviciosIds, combosIds, barberoId: cita.barberoId, excluirCitaId: cita.id }),
        })
      ).data,
    enabled: abierto,
  });

  const reprogramar = useMutacion(
    () => enviar.patch(`/citas/${cita.id}/reprogramar`, { inicio: `${fechaElegida}T${horaElegida}:00-04:00` }),
    { exito: 'Cita reprogramada', invalidar: [['citas'], ['agenda']], alTerminar: () => alCambiar(false) },
  );
  const horarios = disponibilidad.data?.barberos[0]?.horarios ?? [];

  return (
    <Dialogo
      abierto={abierto}
      alCambiar={alCambiar}
      titulo="Reprogramar cita"
      descripcion={`Con ${cita.barbero.nombreCompleto} en ${cita.sucursal.nombre}`}
      pie={
        <Boton disabled={!horaElegida} cargando={reprogramar.isPending} onClick={() => reprogramar.mutate(undefined)}>
          Guardar nuevo horario
        </Boton>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo etiqueta="Nueva fecha">
          <Entrada
            type="date"
            min={dayjs().format('YYYY-MM-DD')}
            value={fechaElegida}
            onChange={(evento) => {
              setFechaElegida(evento.target.value);
              setHoraElegida('');
            }}
          />
        </Campo>
        {disponibilidad.isLoading ? (
          <Cargando />
        ) : horarios.length === 0 ? (
          <EstadoVacio titulo="Sin horarios libres ese día" />
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {horarios.map((horario) => (
              <button
                key={horario}
                onClick={() => setHoraElegida(horario)}
                className={cn(
                  'rounded-lg border py-2 text-sm font-bold',
                  horaElegida === horario ? 'border-primario bg-primario text-primario-texto' : 'border-borde hover:border-primario/60',
                )}
              >
                {horario}
              </button>
            ))}
          </div>
        )}
      </div>
    </Dialogo>
  );
}
