import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Empleado } from './entidades/empleado.entidad';
import { TurnoEmpleado } from './entidades/turno-empleado.entidad';
import { Asistencia } from './entidades/asistencia.entidad';
import { AusenciaEmpleado } from './entidades/ausencia-empleado.entidad';
import { EmpleadosServicio } from './empleados.servicio';
import { AsistenciasServicio } from './asistencias.servicio';
import { AusenciasServicio } from './ausencias.servicio';
import { EmpleadosControlador } from './empleados.controlador';
import { AsistenciasControlador } from './asistencias.controlador';
import { AusenciasControlador } from './ausencias.controlador';
import { PublicoControlador } from './publico.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Empleado, TurnoEmpleado, Asistencia, AusenciaEmpleado])],
  controllers: [EmpleadosControlador, AsistenciasControlador, AusenciasControlador, PublicoControlador],
  providers: [EmpleadosServicio, AsistenciasServicio, AusenciasServicio],
  exports: [EmpleadosServicio, AusenciasServicio],
})
export class EmpleadosModule {}
