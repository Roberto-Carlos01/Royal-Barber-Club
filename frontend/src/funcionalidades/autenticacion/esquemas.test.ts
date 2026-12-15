import { describe, expect, it } from 'vitest';
import { esquemaRegistro } from './esquemas';

const base = {
  nombreCompleto: 'Luis Fernández',
  nombreUsuario: 'luis.fer',
  correo: 'luis@correo.com',
  telefono: '',
  contrasena: 'Clave1234',
  confirmacion: 'Clave1234',
  aceptaTerminos: true,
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
});
