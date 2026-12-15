import Dexie, { type EntityTable } from 'dexie';

export type TipoOperacionLocal = 'ATENCION' | 'VENTA' | 'MOVIMIENTO_CAJA';

export interface OperacionPendiente {
  idLocal: string;
  tipo: TipoOperacionLocal;
  datos: Record<string, unknown>;
  descripcion: string;
  creadoEn: string;
  intentos: number;
  ultimoError?: string;
}

export interface CatalogoLocal {
  clave: string;
  datos: unknown;
  actualizadoEn: string;
}

class BaseLocal extends Dexie {
  operaciones!: EntityTable<OperacionPendiente, 'idLocal'>;
  catalogo!: EntityTable<CatalogoLocal, 'clave'>;

  constructor() {
    super('royal-barber-offline');
    this.version(1).stores({
      operaciones: 'idLocal, tipo, creadoEn',
      catalogo: 'clave',
    });
  }
}

export const baseLocal = new BaseLocal();
