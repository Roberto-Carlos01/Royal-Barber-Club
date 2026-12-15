import { randomBytes } from 'crypto';

export function generarCodigoReferencia(prefijo: string): string {
  const aleatorio = randomBytes(4).toString('hex').toUpperCase();
  const fecha = new Date().toISOString().slice(2, 10).split('-').join('');
  return `${prefijo}-${fecha}-${aleatorio}`;
}

export function generarTokenSeguro(): string {
  return randomBytes(32).toString('hex');
}
