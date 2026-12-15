export enum EstadoCita {
  PENDIENTE = 'PENDIENTE',
  CONFIRMADA = 'CONFIRMADA',
  CANCELADA = 'CANCELADA',
  COMPLETADA = 'COMPLETADA',
  NO_SE_PRESENTO = 'NO_SE_PRESENTO',
}

export const ESTADOS_CITA_ACTIVOS = [EstadoCita.PENDIENTE, EstadoCita.CONFIRMADA];

export enum EstadoAtencion {
  EN_CURSO = 'EN_CURSO',
  FINALIZADA = 'FINALIZADA',
  PAGADA = 'PAGADA',
}

export enum EstadoCombo {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}
