import { Clock, QrCode } from 'lucide-react';
import type { PagoQr } from '@/tipos/contratos';
import { fechaHora, moneda } from '@/lib/utilidades';
import { InsigniaEstado } from '@/componentes/ui/insignia';

export function PanelPagoQr({ pago, expiraEn }: { pago: PagoQr; expiraEn?: string | null }) {
  return (
    <div className="grid gap-5 rounded-md border border-realce/60 bg-realce/10 p-5 sm:grid-cols-[auto_1fr]">
      <img src={pago.qrImagenBase64} alt="Código QR de pago" className="mx-auto size-52 rounded-xl bg-white p-2" />
      <div className="flex flex-col justify-center gap-2">
        <p className="flex items-center gap-2 font-titulo text-sm">
          <QrCode className="size-5 text-primario" /> Paga tu adelanto
        </p>
        <p className="font-cifra text-3xl">{moneda(pago.monto)}</p>
        <p className="text-sm text-texto-suave">
          Escanea el código con tu app bancaria. Referencia: <span className="font-mono font-bold text-texto">{pago.codigoReferencia}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <InsigniaEstado estado={pago.estado} />
          {expiraEn && (
            <span className="flex items-center gap-1 text-texto-suave">
              <Clock className="size-3.5" /> Confirma antes de {fechaHora(expiraEn)}
            </span>
          )}
        </div>
        <p className="text-xs text-texto-suave">
          El encargado verificará tu pago y tu cita pasará a <b>Confirmada</b> automáticamente. Te avisaremos por correo.
        </p>
      </div>
    </div>
  );
}
