import { calcularComision, porcentajeAplicable } from './calculo-comision';

const reglas = { comisionGeneral: 50, comisionConProductos: 40 };

describe('calculo-comision', () => {
  it('aplica 50% a cortes generales', () => {
    expect(calcularComision({ precioUnitario: 40, usaProductos: false, porcentajeComision: null }, reglas)).toEqual({
      porcentaje: 50,
      monto: 20,
    });
  });

  it('aplica el porcentaje reducido cuando el servicio usa productos de la barbería', () => {
    expect(calcularComision({ precioUnitario: 120, usaProductos: true, porcentajeComision: null }, reglas)).toEqual({
      porcentaje: 40,
      monto: 48,
    });
  });

  it('respeta el porcentaje configurado en el servicio', () => {
    expect(porcentajeAplicable({ precioUnitario: 100, usaProductos: true, porcentajeComision: 35 }, reglas)).toBe(35);
  });

  it('redondea a dos decimales', () => {
    expect(calcularComision({ precioUnitario: 33.33, usaProductos: true, porcentajeComision: 37.5 }, reglas).monto).toBe(12.5);
  });
});
