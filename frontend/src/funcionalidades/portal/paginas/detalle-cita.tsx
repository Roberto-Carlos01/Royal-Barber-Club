import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, Clock, MapPin, User, XCircle } from 'lucide-react';
import { useConsulta } from '@/api/consultas';
import type { Cita } from '@/tipos/contratos';
import { Cargando, MensajeError } from '@/componentes/comunes/estados';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { Boton } from '@/componentes/ui/boton';
import { PanelPagoQr } from '@/funcionalidades/citas/componentes/panel-pago-qr';
import { DialogoReprogramar } from '@/funcionalidades/citas/componentes/dialogo-reprogramar';
import { DialogoCancelar } from '@/funcionalidades/citas/componentes/dialogo-cancelar';
import { dayjs, fechaHora, moneda } from '@/lib/utilidades';

export default function PaginaDetalleCita() {
  const { id } = useParams();
  const { data: cita, isLoading, error } = useConsulta<Cita>(['citas', id], `/citas/${id}`);
  const [reprogramar, setReprogramar] = useState(false);
  const [cancelar, setCancelar] = useState(false);

  if (isLoading) {
    return <Cargando />;
  }
  if (error || !cita) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <MensajeError error={error} />
      </div>
    );
  }
  const modificable = ['PENDIENTE', 'CONFIRMADA'].includes(cita.estado);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link to="/mi/citas" className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-texto-suave hover:text-primario">
        <ArrowLeft className="size-4" /> Mis citas
      </Link>
      <div className="rounded-md border border-borde/80 bg-superficie p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-texto-suave">{cita.codigoReferencia}</p>
            <h1 className="mt-1 font-display text-3xl first-letter:uppercase">{dayjs(cita.inicio).format('dddd D [de] MMMM')}</h1>
          </div>
          <InsigniaEstado estado={cita.estado} />
        </div>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div className="flex gap-2">
            <Clock className="size-4 text-primario" /> {dayjs(cita.inicio).format('HH:mm')} – {dayjs(cita.fin).format('HH:mm')}
          </div>
          <div className="flex gap-2">
            <MapPin className="size-4 text-primario" /> {cita.sucursal.nombre}
          </div>
          <div className="flex gap-2">
            <User className="size-4 text-primario" /> {cita.barbero.nombreCompleto}
          </div>
        </dl>
        <div className="mt-6 border-t border-borde pt-4">
          {cita.detallesServicio.map((detalle) => (
            <div key={detalle.id} className="flex justify-between py-1 text-sm">
              <span>{detalle.nombre}</span>
              <span className="font-semibold">{moneda(detalle.precioUnitario)}</span>
            </div>
          ))}
          <div className="mt-2 flex justify-between border-t border-borde pt-2 font-cifra text-lg">
            <span>Total</span>
            <span>{moneda(cita.precioTotal)}</span>
          </div>
          {cita.montoAdelanto > 0 && (
            <p className="mt-1 text-right text-xs text-texto-suave">Adelanto: {moneda(cita.montoAdelanto)}</p>
          )}
        </div>
        {cita.motivoCancelacion && <p className="mt-4 rounded-lg bg-peligro/10 p-3 text-sm text-peligro">{cita.motivoCancelacion}</p>}
      </div>

      {cita.estado === 'PENDIENTE' && cita.pago && (
        <div className="mt-6">
          <PanelPagoQr pago={cita.pago} expiraEn={cita.expiraEn} />
        </div>
      )}

      {modificable && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-texto-suave">
            {cita.dentroDePlazo ? `Puedes modificar hasta el ${fechaHora(cita.limiteCambios)}` : 'Ya no es posible modificar esta cita en línea.'}
          </p>
          <div className="flex gap-2">
            <Boton variante="contorno" disabled={!cita.dentroDePlazo} onClick={() => setReprogramar(true)}>
              <CalendarClock /> Reprogramar
            </Boton>
            <Boton variante="peligro" disabled={!cita.dentroDePlazo} onClick={() => setCancelar(true)}>
              <XCircle /> Cancelar
            </Boton>
          </div>
        </div>
      )}
      {modificable && <DialogoReprogramar cita={cita} abierto={reprogramar} alCambiar={setReprogramar} />}
      {modificable && <DialogoCancelar cita={cita} abierto={cancelar} alCambiar={setCancelar} />}
    </div>
  );
}
