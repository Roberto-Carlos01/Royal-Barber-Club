import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Capacitacion } from './entidades/capacitacion.entidad';
import { CapacitacionesServicio } from './capacitaciones.servicio';
import { CapacitacionesControlador } from './capacitaciones.controlador';

@Module({
  imports: [TypeOrmModule.forFeature([Capacitacion])],
  controllers: [CapacitacionesControlador],
  providers: [CapacitacionesServicio],
})
export class CapacitacionesModule {}
