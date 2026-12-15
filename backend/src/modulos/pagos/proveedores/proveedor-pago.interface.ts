export interface QrGenerado {
  contenido: string;
  imagenBase64: string;
}

export interface ProveedorPago {
  generarQr(monto: number, referencia: string, glosa: string): Promise<QrGenerado>;
}

export const PROVEEDOR_PAGO = Symbol('PROVEEDOR_PAGO');
