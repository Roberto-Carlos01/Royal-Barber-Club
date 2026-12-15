export const EVENTOS = {
  CITA_CREADA: 'cita.creada',
  CITA_ACTUALIZADA: 'cita.actualizada',
  CITA_CONFIRMADA: 'cita.confirmada',
  CITA_CANCELADA: 'cita.cancelada',
  BLOQUEO_ACTUALIZADO: 'bloqueo.actualizado',
  ATENCION_PAGADA: 'atencion.pagada',
  USUARIO_REGISTRADO: 'usuario.registrado',
  RECUPERACION_SOLICITADA: 'usuario.recuperacion',
  STOCK_BAJO: 'inventario.stock-bajo',
} as const;

export interface EventoCita {
  citaId: string;
  sucursalId: string;
}

export interface EventoBloqueo {
  sucursalId: string;
}

export interface EventoTokenUsuario {
  usuarioId: string;
  correo: string;
  nombreCompleto: string;
  token: string;
}

export interface EventoAtencionPagada {
  atencionId: string;
  sucursalId: string;
  clienteId: string | null;
}

export interface EventoStockBajo {
  productoId: string;
  sucursalId: string;
  nombreProducto: string;
  cantidad: number;
  stockMinimo: number;
}
