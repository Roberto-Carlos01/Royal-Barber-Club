import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cita } from './entidades/cita.entidad';
import { DetalleCita } from './entidades/detalle-cita.entidad';
import { CitasServicio } from './citas.servicio';
import { CitasControlador } from './citas.controlador';
import { CitasTareas } from './citas.tareas';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Cita, DetalleCita])],
  controllers: [CitasControlador],
  providers: [CitasServicio, CitasTareas],
  exports: [CitasServicio],
})
export class CitasModule {}
