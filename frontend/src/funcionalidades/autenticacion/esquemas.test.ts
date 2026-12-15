import { describe, expect, it } from 'vitest';
import { esquemaRegistro } from './esquemas';
import { evaluarFortalezaContrasena } from './componentes/indicador-fortaleza';

const base = {
  nombreCompleto: 'Luis Fernández',
  nombreUsuario: 'luis.fer',
  correo: 'luis@correo.com',
  telefono: '',
  contrasena: 'Clave1234',
  confirmacion: 'Clave1234',
  aceptaTerminos: true,
  captchaId: 'captcha-id',
  captchaRespuesta: 'AB34C',
};

describe('esquemaRegistro', () => {
  it('acepta un registro válido', () => {
    expect(esquemaRegistro.safeParse(base).success).toBe(true);
  });

  it('exige que las contraseñas coincidan', () => {
    expect(esquemaRegistro.safeParse({ ...base, confirmacion: 'Otra1234' }).success).toBe(false);
  });

  it('exige aceptar la política de datos personales', () => {
    expect(esquemaRegistro.safeParse({ ...base, aceptaTerminos: false }).success).toBe(false);
  });

  it('rechaza contraseñas sin números', () => {
    expect(esquemaRegistro.safeParse({ ...base, contrasena: 'soloLetras', confirmacion: 'soloLetras' }).success).toBe(false);
  });

  it('exige el código CAPTCHA', () => {
    expect(esquemaRegistro.safeParse({ ...base, captchaRespuesta: '' }).success).toBe(false);
  });
});

describe('evaluarFortalezaContrasena', () => {
  it('clasifica como débil si es corta o solo tiene letras', () => {
    expect(evaluarFortalezaContrasena('abc123').nivel).toBe('debil');
    expect(evaluarFortalezaContrasena('sololetras').nivel).toBe('debil');
  });

  it('clasifica como intermedia cuando cumple 8+ caracteres con letras y números', () => {
    expect(evaluarFortalezaContrasena('clave123').nivel).toBe('intermedia');
  });

  it('clasifica como fuerte con 10+ caracteres, mayúsculas, minúsculas, números y símbolo', () => {
    expect(evaluarFortalezaContrasena('Barberia@2026').nivel).toBe('fuerte');
  });
});
