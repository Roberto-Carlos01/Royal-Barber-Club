import { resumirMovimientos } from './calculo-caja';
import { MetodoPago, TipoMovimientoCaja } from '../../comun/enumeraciones/finanzas.enum';

describe('resumirMovimientos', () => {
  it('calcula el efectivo esperado considerando solo movimientos en efectivo', () => {
    const resumen = resumirMovimientos(100, [
      { tipo: TipoMovimientoCaja.INGRESO, metodo: MetodoPago.EFECTIVO, monto: 50 },
      { tipo: TipoMovimientoCaja.INGRESO, metodo: MetodoPago.EFECTIVO, monto: 35.5 },
      { tipo: TipoMovimientoCaja.INGRESO, metodo: MetodoPago.QR, monto: 80 },
      { tipo: TipoMovimientoCaja.EGRESO, metodo: MetodoPago.EFECTIVO, monto: 20 },
    ]);
    expect(resumen.ingresosEfectivo).toBe(85.5);
    expect(resumen.ingresosQr).toBe(80);
    expect(resumen.egresosEfectivo).toBe(20);
    expect(resumen.totalIngresos).toBe(165.5);
    expect(resumen.montoEsperadoEfectivo).toBe(165.5);
  });

  it('devuelve el monto inicial cuando no hay movimientos', () => {
    expect(resumirMovimientos(200, []).montoEsperadoEfectivo).toBe(200);
  });
});
