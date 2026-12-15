import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BloqueoHorario } from './entidades/bloqueo-horario.entidad';
import { Cita } from '../citas/entidades/cita.entidad';
import { Capacitacion } from '../capacitaciones/entidades/capacitacion.entidad';
import { AgendaServicio } from './agenda.servicio';
import { DisponibilidadServicio } from './disponibilidad.servicio';
import { AgendaGateway } from './agenda.gateway';
import { AgendaControlador } from './agenda.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([BloqueoHorario, Cita, Capacitacion])],
  controllers: [AgendaControlador],
  providers: [AgendaServicio, DisponibilidadServicio, AgendaGateway],
  exports: [AgendaServicio, DisponibilidadServicio],
})
export class AgendaModule {}
