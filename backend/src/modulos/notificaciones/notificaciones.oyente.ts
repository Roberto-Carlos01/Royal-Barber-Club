import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EVENTOS, EventoCita, EventoStockBajo, EventoTokenUsuario } from '../../comun/eventos/eventos-dominio';
import { Cita } from '../citas/entidades/cita.entidad';
import { NotificacionesServicio } from './notificaciones.servicio';
import { fechaLocal } from '../../comun/utilidades/fechas';
import { escaparHtml } from '../../comun/utilidades/html';

@Injectable()
export class NotificacionesOyente {
  private readonly urlFrontend: string;

  constructor(
    private readonly notificaciones: NotificacionesServicio,
    @InjectRepository(Cita)
    private readonly citas: Repository<Cita>,
    configuracion: ConfigService,
  ) {
    this.urlFrontend = configuracion.get<string>('URL_FRONTEND', 'http://localhost:5173');
  }

  @OnEvent(EVENTOS.USUARIO_REGISTRADO, { async: true })
  async alRegistrarUsuario(evento: EventoTokenUsuario) {
    const enlace = `${this.urlFrontend}/verificar-correo?token=${evento.token}`;
    await this.notificaciones.enviarCorreoDirecto(
      evento.correo,
      'Verifica tu correo electrónico',
      `<p>Hola ${escaparHtml(evento.nombreCompleto)},</p><p>Gracias por registrarte. Confirma tu correo haciendo clic en el siguiente enlace:</p><p><a href="${enlace}">${enlace}</a></p><p>El enlace vence en 24 horas.</p>`,
    );
  }

  @OnEvent(EVENTOS.RECUPERACION_SOLICITADA, { async: true })
  async alSolicitarRecuperacion(evento: EventoTokenUsuario) {
    const enlace = `${this.urlFrontend}/restablecer-contrasena?token=${evento.token}`;
    await this.notificaciones.enviarCorreoDirecto(
      evento.correo,
      'Recuperación de contraseña',
      `<p>Hola ${escaparHtml(evento.nombreCompleto)},</p><p>Para restablecer tu contraseña ingresa al siguiente enlace:</p><p><a href="${enlace}">${enlace}</a></p><p>Si no lo solicitaste, ignora este mensaje. El enlace vence en 1 hora.</p>`,
    );
  }

  @OnEvent(EVENTOS.CITA_CREADA, { async: true })
  async alCrearCita(evento: EventoCita) {
    const cita = await this.cargarCita(evento.citaId);
    if (!cita) {
      return;
    }
    if (cita.cliente.usuarioId) {
      await this.notificaciones.notificar({
        usuarioId: cita.cliente.usuarioId,
        tipo: 'CITA_CREADA',
        titulo: 'Reserva registrada',
        mensaje: `<p>Tu reserva <b>${cita.codigoReferencia}</b> para el ${this.formatear(cita.inicio)} en ${escaparHtml(cita.sucursal.nombre)} fue registrada.</p><p>Realiza el pago del adelanto de <b>Bs ${cita.montoAdelanto.toFixed(2)}</b> mediante QR para confirmarla.</p>`,
      });
    }
    await this.notificaciones.notificarARoles(
      ['ADMINISTRADOR', 'ENCARGADO'],
      cita.sucursalId,
      'PAGO_PENDIENTE',
      'Nueva reserva pendiente de pago',
      `Reserva ${cita.codigoReferencia} de ${cita.cliente.nombreCompleto} para el ${this.formatear(cita.inicio)}`,
    );
  }

  @OnEvent(EVENTOS.CITA_CONFIRMADA, { async: true })
  async alConfirmarCita(evento: EventoCita) {
    const cita = await this.cargarCita(evento.citaId);
    if (!cita?.cliente.usuarioId) {
      return;
    }
    await this.notificaciones.notificar({
      usuarioId: cita.cliente.usuarioId,
      tipo: 'CITA_CONFIRMADA',
      titulo: 'Cita confirmada',
      mensaje: `<p>Tu cita <b>${cita.codigoReferencia}</b> fue confirmada para el ${this.formatear(cita.inicio)} con ${escaparHtml(cita.barbero.nombreCompleto)} en ${escaparHtml(cita.sucursal.nombre)}.</p>`,
      telefono: cita.cliente.telefono,
    });
  }

  @OnEvent(EVENTOS.CITA_CANCELADA, { async: true })
  async alCancelarCita(evento: EventoCita) {
    const cita = await this.cargarCita(evento.citaId);
    if (!cita?.cliente.usuarioId) {
      return;
    }
    await this.notificaciones.notificar({
      usuarioId: cita.cliente.usuarioId,
      tipo: 'CITA_CANCELADA',
      titulo: 'Cita cancelada',
      mensaje: `<p>La cita <b>${cita.codigoReferencia}</b> del ${this.formatear(cita.inicio)} fue cancelada.</p><p>${escaparHtml(cita.motivoCancelacion)}</p>`,
    });
  }

  @OnEvent(EVENTOS.STOCK_BAJO, { async: true })
  async alDetectarStockBajo(evento: EventoStockBajo) {
    await this.notificaciones.notificarARoles(
      ['ADMINISTRADOR', 'ENCARGADO'],
      evento.sucursalId,
      'STOCK_BAJO',
      'Alerta de stock bajo',
      `${evento.nombreProducto}: quedan ${evento.cantidad} unidades (mínimo ${evento.stockMinimo})`,
    );
  }

  async enviarRecordatorio(cita: Cita, horas: number) {
    if (!cita.cliente.usuarioId) {
      return;
    }
    await this.notificaciones.notificar({
      usuarioId: cita.cliente.usuarioId,
      tipo: 'RECORDATORIO',
      titulo: `Recordatorio: tu cita es en ${horas} horas`,
      mensaje: `<p>Te esperamos el ${this.formatear(cita.inicio)} en ${escaparHtml(cita.sucursal.nombre)} con ${escaparHtml(cita.barbero.nombreCompleto)}.</p>`,
      telefono: cita.cliente.telefono,
    });
  }

  private cargarCita(id: string) {
    return this.citas.findOne({ where: { id }, relations: { cliente: true, sucursal: true, barbero: true } });
  }

  private formatear(fecha: Date) {
    return fechaLocal(fecha).format('DD/MM/YYYY [a las] HH:mm');
  }
}
