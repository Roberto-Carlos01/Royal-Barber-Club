import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';
import { CanalEnvio, MensajeSaliente } from './canal-envio.interface';

@Injectable()
export class CorreoCanal implements CanalEnvio {
  readonly nombre = 'EMAIL';
  private readonly registro = new Logger(CorreoCanal.name);
  private readonly transportador: Transporter;
  private readonly remitente: string;

  constructor(configuracion: ConfigService) {
    const usuario = configuracion.get<string>('SMTP_USUARIO');
    this.transportador = createTransport({
      host: configuracion.get<string>('SMTP_HOST', 'localhost'),
      port: Number(configuracion.get<string>('SMTP_PUERTO', '1025')),
      secure: configuracion.get<string>('SMTP_SEGURO') === 'true',
      auth: usuario ? { user: usuario, pass: configuracion.get<string>('SMTP_CONTRASENA') } : undefined,
    });
    this.remitente = configuracion.get<string>('SMTP_REMITENTE', 'Royal Barber Club <no-responder@royalbarber.bo>');
  }

  async enviar(mensaje: MensajeSaliente): Promise<boolean> {
    try {
      await this.transportador.sendMail({
        from: this.remitente,
        to: mensaje.destino,
        subject: mensaje.asunto,
        html: this.plantilla(mensaje.asunto, mensaje.contenido),
      });
      return true;
    } catch (error) {
      this.registro.warn(`No se pudo enviar el correo a ${mensaje.destino}: ${(error as Error).message}`);
      return false;
    }
  }

  private plantilla(titulo: string, contenido: string): string {
    return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5e5e5;border-radius:8px;overflow:hidden">
      <div style="background:#111;color:#d4a24c;padding:16px 24px;font-size:20px;font-weight:bold">Royal Barber Club</div>
      <div style="padding:24px;color:#222"><h2 style="margin-top:0">${titulo}</h2>${contenido}</div>
      <div style="background:#f6f6f6;padding:12px 24px;font-size:12px;color:#777">Senkata · Villa Adela — El Alto, Bolivia</div>
    </div>`;
  }
}
