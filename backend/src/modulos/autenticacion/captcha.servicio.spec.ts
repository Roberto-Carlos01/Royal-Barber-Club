import { BadRequestException } from '@nestjs/common';
import { CaptchaServicio } from './captcha.servicio';

describe('CaptchaServicio', () => {
  it('genera un SVG válido y rechaza respuestas incorrectas o reutilizadas', () => {
    const servicio = new CaptchaServicio();
    const { captchaId, imagenSvg } = servicio.generar();
    expect(captchaId).toBeTruthy();
    expect(imagenSvg).toContain('<svg');
    expect(() => servicio.validar(captchaId, 'WRONG')).toThrow(BadRequestException);
    expect(() => servicio.validar(captchaId, 'WRONG')).toThrow(BadRequestException);
  });

  it('acepta el código generado una sola vez sin importar mayúsculas', () => {
    const servicio = new CaptchaServicio();
    const { captchaId, imagenSvg } = servicio.generar();
    const coincidencias = [...imagenSvg.matchAll(/>([23456789ABCDEFGHJKLMNPQRSTUVWXYZ])<\/text>/g)].map((m) => m[1]);
    const codigo = coincidencias.join('');
    expect(codigo).toHaveLength(5);
    expect(() => servicio.validar(captchaId, codigo.toLowerCase())).not.toThrow();
    expect(() => servicio.validar(captchaId, codigo)).toThrow(BadRequestException);
  });
});
