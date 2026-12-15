import { describe, expect, it } from 'vitest';
import { cn, iniciales, moneda } from './utilidades';

describe('utilidades', () => {
  it('obtiene las iniciales de un nombre completo', () => {
    expect(iniciales('José Luis Quispe')).toBe('JL');
    expect(iniciales('marco')).toBe('M');
  });

  it('formatea montos en bolivianos', () => {
    expect(moneda(1234.5).replace(/\s/g, ' ')).toBe('Bs 1.234,50');
  });

  it('combina clases de Tailwind resolviendo conflictos', () => {
    expect(cn('px-2 text-sm', 'px-4')).toBe('text-sm px-4');
  });
});
