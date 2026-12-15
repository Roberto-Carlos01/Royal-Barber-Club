export function redondear(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function aplicarDescuento(monto: number, porcentaje: number): number {
  return redondear(monto * (1 - porcentaje / 100));
}

export function calcularPorcentaje(monto: number, porcentaje: number): number {
  return redondear((monto * porcentaje) / 100);
}
