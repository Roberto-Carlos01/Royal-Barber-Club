import { ValueTransformer } from 'typeorm';

export const transformadorDecimal: ValueTransformer = {
  to: (valor?: number | null) => valor,
  from: (valor?: string | null) => (valor === null || valor === undefined ? null : Number(valor)),
};

export const columnaMonto = {
  type: 'numeric' as const,
  precision: 12,
  scale: 2,
  default: 0,
  transformer: transformadorDecimal,
};
