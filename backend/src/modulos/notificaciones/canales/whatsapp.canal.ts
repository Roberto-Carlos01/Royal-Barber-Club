import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CanalEnvio, MensajeSaliente } from './canal-envio.interface';

@Injectable()
export class WhatsappCanal implements CanalEnvio {
  readonly nombre = 'WHATSAPP';
  private readonly registro = new Logger(WhatsappCanal.name);
  private readonly habilitado: boolean;
  private readonly urlApi?: string;
  private readonly tokenApi?: string;

  constructor(configuracion: ConfigService) {
    this.urlApi = configuracion.get<string>('WHATSAPP_URL_API');
    this.tokenApi = configuracion.get<string>('WHATSAPP_TOKEN');
    this.habilitado = Boolean(this.urlApi && this.tokenApi);
  }

  async enviar(mensaje: MensajeSaliente): Promise<boolean> {
    if (!this.habilitado || !this.urlApi) {
      this.registro.debug(`WhatsApp deshabilitado, mensaje para ${mensaje.destino} no enviado`);
      return false;
    }
    try {
      const respuesta = await fetch(this.urlApi, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.tokenApi}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: mensaje.destino,
          type: 'text',
          text: { body: `${mensaje.asunto}\n${mensaje.contenido.replace(/<[^>]+>/g, '')}` },
        }),
      });
      return respuesta.ok;
    } catch (error) {
      this.registro.warn(`Fallo al enviar WhatsApp: ${(error as Error).message}`);
      return false;
    }
  }
}
