import { cabeEnVentanas, calcularHorariosLibres, intersectar, seSolapan } from './calculo-horarios';

const MINUTO = 60000;
const hora = (h: number, m = 0) => (h * 60 + m) * MINUTO;

describe('calculo-horarios', () => {
  it('detecta solapamiento entre intervalos', () => {
    expect(seSolapan({ inicio: hora(9), fin: hora(10) }, { inicio: hora(9, 30), fin: hora(10, 30) })).toBe(true);
    expect(seSolapan({ inicio: hora(9), fin: hora(10) }, { inicio: hora(10), fin: hora(11) })).toBe(false);
  });

  it('intersecta ventanas de trabajo con horario de sucursal', () => {
    expect(intersectar({ inicio: hora(8), fin: hora(14) }, { inicio: hora(9), fin: hora(20) })).toEqual({
      inicio: hora(9),
      fin: hora(14),
    });
    expect(intersectar({ inicio: hora(8), fin: hora(9) }, { inicio: hora(9), fin: hora(20) })).toBeNull();
  });

  it('genera horarios libres respetando citas ocupadas', () => {
    const libres = calcularHorariosLibres({
      ventanas: [{ inicio: hora(9), fin: hora(12) }],
      ocupados: [{ inicio: hora(10), fin: hora(10, 45) }],
      duracionMs: 30 * MINUTO,
      intervaloMs: 30 * MINUTO,
      inicioMinimo: 0,
    });
    expect(libres).toEqual([hora(9), hora(9, 30), hora(11), hora(11, 30)]);
  });

  it('descarta horarios anteriores al inicio mínimo', () => {
    const libres = calcularHorariosLibres({
      ventanas: [{ inicio: hora(9), fin: hora(11) }],
      ocupados: [],
      duracionMs: 60 * MINUTO,
      intervaloMs: 30 * MINUTO,
      inicioMinimo: hora(9, 15),
    });
    expect(libres).toEqual([hora(9, 30), hora(10)]);
  });

  it('verifica que un servicio quepa dentro del turno', () => {
    const ventanas = [{ inicio: hora(9), fin: hora(13) }];
    expect(cabeEnVentanas({ inicio: hora(12), fin: hora(13) }, ventanas)).toBe(true);
    expect(cabeEnVentanas({ inicio: hora(12, 30), fin: hora(13, 30) }, ventanas)).toBe(false);
  });
});
