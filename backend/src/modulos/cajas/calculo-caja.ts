import { MetodoPago, TipoMovimientoCaja } from '../../comun/enumeraciones/finanzas.enum';
import { redondear } from '../../comun/utilidades/monto';

export interface MovimientoResumible {
  tipo: TipoMovimientoCaja;
  metodo: MetodoPago;
  monto: number;
}

export interface ResumenCaja {
  ingresosEfectivo: number;
  egresosEfectivo: number;
  ingresosQr: number;
  egresosQr: number;
  totalIngresos: number;
  totalEgresos: number;
  montoEsperadoEfectivo: number;
}

export function resumirMovimientos(montoInicial: number, movimientos: MovimientoResumible[]): ResumenCaja {
  const sumar = (tipo: TipoMovimientoCaja, metodo: MetodoPago) =>
    redondear(
      movimientos
        .filter((movimiento) => movimiento.tipo === tipo && movimiento.metodo === metodo)
        .reduce((suma, movimiento) => suma + movimiento.monto, 0),
    );
  const ingresosEfectivo = sumar(TipoMovimientoCaja.INGRESO, MetodoPago.EFECTIVO);
  const egresosEfectivo = sumar(TipoMovimientoCaja.EGRESO, MetodoPago.EFECTIVO);
  const ingresosQr = sumar(TipoMovimientoCaja.INGRESO, MetodoPago.QR);
  const egresosQr = sumar(TipoMovimientoCaja.EGRESO, MetodoPago.QR);
  return {
    ingresosEfectivo,
    egresosEfectivo,
    ingresosQr,
    egresosQr,
    totalIngresos: redondear(ingresosEfectivo + ingresosQr),
    totalEgresos: redondear(egresosEfectivo + egresosQr),
    montoEsperadoEfectivo: redondear(montoInicial + ingresosEfectivo - egresosEfectivo),
  };
}
