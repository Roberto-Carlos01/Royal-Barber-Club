import { calcularPorcentaje } from '../../comun/utilidades/monto';

export interface ReglasComision {
  comisionGeneral: number;
  comisionConProductos: number;
}

export interface ItemComisionable {
  precioUnitario: number;
  usaProductos: boolean;
  porcentajeComision: number | null;
}

export function porcentajeAplicable(item: ItemComisionable, reglas: ReglasComision): number {
  if (item.porcentajeComision !== null && item.porcentajeComision !== undefined) {
    return item.porcentajeComision;
  }
  return item.usaProductos ? reglas.comisionConProductos : reglas.comisionGeneral;
}

export function calcularComision(item: ItemComisionable, reglas: ReglasComision) {
  const porcentaje = porcentajeAplicable(item, reglas);
  return { porcentaje, monto: calcularPorcentaje(item.precioUnitario, porcentaje) };
}
