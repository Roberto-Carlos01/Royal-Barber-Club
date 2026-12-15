import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash, randomInt, randomUUID } from 'crypto';

interface RegistroCaptcha {
  hash: string;
  expiraEn: number;
}

const CARACTERES = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const LONGITUD_CODIGO = 5;
const TTL_MS = 5 * 60 * 1000;
const PALETA_TRAZOS = ['#16181D', '#D97745', '#2563EB', '#7C3AED', '#0F172A'];

@Injectable()
export class CaptchaServicio {
  private readonly registros = new Map<string, RegistroCaptcha>();

  generar(): { captchaId: string; imagenSvg: string } {
    this.limpiarExpirados();
    const codigo = Array.from({ length: LONGITUD_CODIGO }, () => CARACTERES[randomInt(CARACTERES.length)]).join('');
    const captchaId = randomUUID();
    this.registros.set(captchaId, {
      hash: this.hash(codigo),
      expiraEn: Date.now() + TTL_MS,
    });
    return { captchaId, imagenSvg: this.construirSvg(codigo) };
  }

  validar(captchaId: string, respuesta: string): void {
    this.limpiarExpirados();
    const registro = this.registros.get(captchaId);
    this.registros.delete(captchaId);
    if (!registro || registro.expiraEn < Date.now()) {
      throw new BadRequestException('El código CAPTCHA expiró o es inválido. Solicita uno nuevo.');
    }
    if (this.hash(respuesta) !== registro.hash) {
      throw new BadRequestException('El código CAPTCHA ingresado no coincide.');
    }
  }

  private hash(valor: string): string {
    return createHash('sha256').update(valor.trim().toUpperCase()).digest('hex');
  }

  private limpiarExpirados(): void {
    const ahora = Date.now();
    for (const [clave, registro] of this.registros.entries()) {
      if (registro.expiraEn < ahora) {
        this.registros.delete(clave);
      }
    }
  }

  private construirSvg(codigo: string): string {
    const ancho = 180;
    const alto = 54;
    const lineas = Array.from({ length: 5 }, () => {
      const x1 = randomInt(0, 40);
      const y1 = randomInt(4, alto - 4);
      const x2 = randomInt(ancho - 40, ancho);
      const y2 = randomInt(4, alto - 4);
      const color = PALETA_TRAZOS[randomInt(PALETA_TRAZOS.length)];
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-opacity="0.22" stroke-width="1.5" />`;
    }).join('');

    const puntos = Array.from({ length: 14 }, () => {
      const cx = randomInt(8, ancho - 8);
      const cy = randomInt(6, alto - 6);
      const color = PALETA_TRAZOS[randomInt(PALETA_TRAZOS.length)];
      return `<circle cx="${cx}" cy="${cy}" r="1.3" fill="${color}" fill-opacity="0.28" />`;
    }).join('');

    const letras = codigo
      .split('')
      .map((caracter, indice) => {
        const x = 22 + indice * 30 + randomInt(-2, 3);
        const y = 35 + randomInt(-4, 5);
        const rotacion = randomInt(-16, 17);
        const color = PALETA_TRAZOS[randomInt(PALETA_TRAZOS.length)];
        return `<text x="${x}" y="${y}" fill="${color}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="24" font-weight="700" transform="rotate(${rotacion} ${x} ${y})">${caracter}</text>`;
      })
      .join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="Código CAPTCHA"><rect width="${ancho}" height="${alto}" rx="10" fill="#F3F3EF" />${lineas}${puntos}${letras}</svg>`;
  }
}
