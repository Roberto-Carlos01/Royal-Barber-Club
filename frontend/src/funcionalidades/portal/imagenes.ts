import type { Combo, Servicio } from '@/tipos/contratos';

export const IMAGENES = {
  retrato: '/imagenes/retrato-navaja.jpg',
  degradado: '/imagenes/corte-degradado.jpg',
  barba: '/imagenes/perfilado-barba.jpg',
  afeitado: '/imagenes/afeitado-toalla.jpg',
  texturizado: '/imagenes/corte-texturizado.jpg',
  productos: '/imagenes/productos.jpg',
  salon: '/imagenes/salon.jpg',
  poste: '/imagenes/poste.jpg',
  trabajando: '/imagenes/barbero-trabajando.jpg',
  cliente: '/imagenes/cliente-sonrie.jpg',
} as const;

const REGLAS: Array<[RegExp, string]> = [
  [/afeitad|toalla/i, IMAGENES.afeitado],
  [/barba|perfilad/i, IMAGENES.barba],
  [/degradad|fade/i, IMAGENES.degradado],
  [/tinte|color|tratamiento|capilar/i, IMAGENES.productos],
  [/infantil|niñ/i, IMAGENES.cliente],
  [/corte/i, IMAGENES.texturizado],
];

export function imagenDe(elemento: Pick<Servicio, 'nombre' | 'categoria'> | Pick<Combo, 'nombre'>) {
  const texto = `${elemento.nombre} ${'categoria' in elemento ? (elemento.categoria ?? '') : ''}`;
  return REGLAS.find(([patron]) => patron.test(texto))?.[1] ?? IMAGENES.trabajando;
}
