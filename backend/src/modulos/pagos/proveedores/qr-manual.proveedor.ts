import { Injectable } from '@nestjs/common';
import { toDataURL } from 'qrcode';
import { ProveedorPago, QrGenerado } from './proveedor-pago.interface';
import { ConfiguracionNegocioServicio } from '../../configuracion-negocio/configuracion-negocio.servicio';

@Injectable()
export class QrManualProveedor implements ProveedorPago {
  constructor(private readonly configuracion: ConfiguracionNegocioServicio) {}

  async generarQr(monto: number, referencia: string, glosa: string): Promise<QrGenerado> {
    const contenido = JSON.stringify({
      banco: this.configuracion.obtenerTexto('cuentaQrBanco'),
      cuenta: this.configuracion.obtenerTexto('cuentaQrNumero'),
      titular: this.configuracion.obtenerTexto('cuentaQrTitular'),
      moneda: 'BOB',
      monto: monto.toFixed(2),
      referencia,
      glosa,
    });
    const imagenBase64 = await toDataURL(contenido, { errorCorrectionLevel: 'M', margin: 2, width: 320 });
    return { contenido, imagenBase64 };
  }
}
