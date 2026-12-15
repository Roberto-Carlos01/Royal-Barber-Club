import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AutenticacionServicio } from './autenticacion.servicio';
import { AutenticacionControlador } from './autenticacion.controlador';
import { JwtEstrategia } from './jwt.estrategia';
import { CaptchaServicio } from './captcha.servicio';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configuracion: ConfigService) => ({
        secret: configuracion.getOrThrow<string>('JWT_SECRETO_ACCESO'),
        signOptions: { expiresIn: configuracion.get('JWT_EXPIRACION_ACCESO', '15m') },
      }),
    }),
  ],
  controllers: [AutenticacionControlador],
  providers: [AutenticacionServicio, JwtEstrategia, CaptchaServicio],
})
export class AutenticacionModule {}
