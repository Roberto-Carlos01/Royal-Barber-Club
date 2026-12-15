import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Auditoria } from './entidades/auditoria.entidad';
import { AuditoriaServicio } from './auditoria.servicio';
import { AuditoriaControlador } from './auditoria.controlador';
import { AuditoriaInterceptor } from './auditoria.interceptor';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Auditoria])],
  controllers: [AuditoriaControlador],
  providers: [AuditoriaServicio, { provide: APP_INTERCEPTOR, useClass: AuditoriaInterceptor }],
  exports: [AuditoriaServicio],
})
export class AuditoriaModule {}
