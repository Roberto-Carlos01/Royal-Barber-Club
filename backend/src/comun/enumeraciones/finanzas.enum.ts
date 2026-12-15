export enum MetodoPago {
  EFECTIVO = 'EFECTIVO',
  QR = 'QR',
}

export enum TipoPago {
  ADELANTO = 'ADELANTO',
  ATENCION = 'ATENCION',
  VENTA = 'VENTA',
}

export enum EstadoPago {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADO = 'CONFIRMADO',
  RECHAZADO = 'RECHAZADO',
}

export enum EstadoCaja {
  ABIERTA = 'ABIERTA',
  CERRADA = 'CERRADA',
}

export enum TipoMovimientoCaja {
  INGRESO = 'INGRESO',
  EGRESO = 'EGRESO',
}

export enum TipoMovimientoInventario {
  ENTRADA = 'ENTRADA',
  SALIDA = 'SALIDA',
  AJUSTE = 'AJUSTE',
  TRANSFERENCIA = 'TRANSFERENCIA',
}

export enum TipoMovimientoPuntos {
  ACUMULACION = 'ACUMULACION',
  CANJE = 'CANJE',
  AJUSTE = 'AJUSTE',
}
