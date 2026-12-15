import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Atencion } from './entidades/atencion.entidad';
import { DetalleAtencion } from './entidades/detalle-atencion.entidad';
import { Valoracion } from './entidades/valoracion.entidad';
import { AtencionesServicio } from './atenciones.servicio';
import { AtencionesControlador } from './atenciones.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Atencion, DetalleAtencion, Valoracion])],
  controllers: [AtencionesControlador],
  providers: [AtencionesServicio],
  exports: [AtencionesServicio],
})
export class AtencionesModule {}
