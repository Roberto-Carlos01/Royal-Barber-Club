import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sucursal } from './entidades/sucursal.entidad';
import { HorarioSucursal } from './entidades/horario-sucursal.entidad';
import { SucursalesServicio } from './sucursales.servicio';
import { SucursalesControlador } from './sucursales.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Sucursal, HorarioSucursal])],
  controllers: [SucursalesControlador],
  providers: [SucursalesServicio],
  exports: [SucursalesServicio],
})
export class SucursalesModule {}
