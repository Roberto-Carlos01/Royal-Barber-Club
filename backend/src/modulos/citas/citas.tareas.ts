import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CitasServicio } from './citas.servicio';
import { NotificacionesOyente } from '../notificaciones/notificaciones.oyente';

@Injectable()
export class CitasTareas {
  private readonly registro = new Logger(CitasTareas.name);

  constructor(
    private readonly citas: CitasServicio,
    private readonly notificaciones: NotificacionesOyente,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async expirarReservas() {
    const cantidad = await this.citas.expirarReservasPendientes();
    if (cantidad > 0) {
      this.registro.log(`${cantidad} reservas expiradas por falta de pago`);
    }
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async enviarRecordatorios() {
    for (const cita of await this.citas.citasParaRecordatorio(2, 'recordatorio2Enviado')) {
      await this.notificaciones.enviarRecordatorio(cita, 2);
      await this.citas.marcarRecordatorio(cita.id, 'recordatorio2Enviado');
      await this.citas.marcarRecordatorio(cita.id, 'recordatorio24Enviado');
    }
    for (const cita of await this.citas.citasParaRecordatorio(24, 'recordatorio24Enviado')) {
      await this.notificaciones.enviarRecordatorio(cita, 24);
      await this.citas.marcarRecordatorio(cita.id, 'recordatorio24Enviado');
    }
  }
}
