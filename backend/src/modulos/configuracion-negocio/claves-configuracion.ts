export const VALORES_POR_DEFECTO = {
  porcentajeAdelanto: { valor: '30', descripcion: 'Porcentaje del precio total cobrado como adelanto al reservar' },
  horasMinimasCancelacion: { valor: '3', descripcion: 'Horas mínimas de antelación para cancelar o reprogramar' },
  minutosExpiracionReserva: { valor: '60', descripcion: 'Minutos para confirmar el pago del adelanto antes de expirar la reserva' },
  comisionGeneral: { valor: '50', descripcion: 'Porcentaje de comisión para cortes generales' },
  comisionConProductos: { valor: '40', descripcion: 'Porcentaje de comisión para servicios que usan productos de la barbería' },
  comisionVentaProductos: { valor: '10', descripcion: 'Porcentaje de comisión por venta de productos' },
  bolivianosPorPunto: { valor: '10', descripcion: 'Bolivianos consumidos para acumular un punto de fidelidad' },
  valorPuntoBolivianos: { valor: '0.5', descripcion: 'Valor en bolivianos de cada punto al canjearlo' },
  visitasClienteFrecuente: { valor: '4', descripcion: 'Visitas en los últimos 90 días para considerar cliente frecuente' },
  intervaloAgendaMinutos: { valor: '30', descripcion: 'Intervalo entre horarios disponibles de la agenda' },
  cuentaQrBanco: { valor: 'Banco Unión', descripcion: 'Banco de la cuenta receptora de pagos QR' },
  cuentaQrNumero: { valor: '10000000000', descripcion: 'Número de cuenta receptora de pagos QR' },
  cuentaQrTitular: { valor: 'Royal Barber Club', descripcion: 'Titular de la cuenta receptora de pagos QR' },
} as const;

export type ClaveConfiguracion = keyof typeof VALORES_POR_DEFECTO;

export const CLAVES_CONFIGURACION = Object.keys(VALORES_POR_DEFECTO) as ClaveConfiguracion[];
