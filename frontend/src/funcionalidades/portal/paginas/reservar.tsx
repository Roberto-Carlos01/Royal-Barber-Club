import { useNavigate } from 'react-router-dom';
import { AsistenteReserva } from '@/funcionalidades/citas/componentes/asistente-reserva';

export default function PaginaReservar() {
  const navegar = useNavigate();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-4xl">Reserva tu cita</h1>
      <p className="mb-8 mt-2 text-texto-suave">Elige sucursal, servicios y el horario que más te acomode.</p>
      <AsistenteReserva alCompletar={(cita) => navegar(`/mi/citas/${cita.id}`, { state: { pago: cita.pago } })} />
    </div>
  );
}
