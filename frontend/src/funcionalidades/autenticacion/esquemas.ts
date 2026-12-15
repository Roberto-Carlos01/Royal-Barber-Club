import { z } from 'zod';

const contrasenaSegura = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .max(64, 'Máximo 64 caracteres')
  .regex(/[A-Za-z]/, 'Debe incluir letras')
  .regex(/[0-9]/, 'Debe incluir números');

export const esquemaInicioSesion = z.object({
  identificador: z.string().min(1, 'Ingrese su correo o usuario'),
  contrasena: z.string().min(1, 'Ingrese su contraseña'),
  captchaId: z.string().min(1, 'Recargue el CAPTCHA'),
  captchaRespuesta: z.string().min(1, 'Ingrese el código CAPTCHA'),
});

export const esquemaRegistro = z
  .object({
    nombreCompleto: z.string().min(3, 'Ingrese su nombre completo').max(150),
    nombreUsuario: z.string().regex(/^[a-zA-Z0-9_.]{4,50}$/, 'De 4 a 50 caracteres: letras, números, punto o guion bajo'),
    correo: z.string().email('Correo inválido'),
    telefono: z.string().regex(/^[0-9+ ]{7,20}$/, 'Teléfono inválido').or(z.literal('')).optional(),
    contrasena: contrasenaSegura,
    confirmacion: z.string(),
    aceptaTerminos: z.boolean().refine((valor) => valor, 'Debe aceptar la política de datos'),
    captchaId: z.string().min(1, 'Recargue el CAPTCHA'),
    captchaRespuesta: z.string().min(1, 'Ingrese el código CAPTCHA'),
  })
  .refine((datos) => datos.contrasena === datos.confirmacion, { path: ['confirmacion'], message: 'Las contraseñas no coinciden' });

export const esquemaCorreo = z.object({ correo: z.string().email('Correo inválido') });

export const esquemaRestablecer = z
  .object({ nuevaContrasena: contrasenaSegura, confirmacion: z.string() })
  .refine((datos) => datos.nuevaContrasena === datos.confirmacion, { path: ['confirmacion'], message: 'Las contraseñas no coinciden' });

export const esquemaCambioContrasena = z
  .object({ contrasenaActual: z.string().min(1, 'Requerido'), nuevaContrasena: contrasenaSegura, confirmacion: z.string() })
  .refine((datos) => datos.nuevaContrasena === datos.confirmacion, { path: ['confirmacion'], message: 'Las contraseñas no coinciden' });

export type DatosInicioSesion = z.infer<typeof esquemaInicioSesion>;
export type DatosRegistro = z.infer<typeof esquemaRegistro>;
export type DatosCorreo = z.infer<typeof esquemaCorreo>;
export type DatosRestablecer = z.infer<typeof esquemaRestablecer>;
export type DatosCambioContrasena = z.infer<typeof esquemaCambioContrasena>;
