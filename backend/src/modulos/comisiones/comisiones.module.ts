import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Comision } from './entidades/comision.entidad';
import { LiquidacionComision } from './entidades/liquidacion-comision.entidad';
import { ComisionesServicio } from './comisiones.servicio';
import { ComisionesControlador } from './comisiones.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Comision, LiquidacionComision])],
  controllers: [ComisionesControlador],
  providers: [ComisionesServicio],
  exports: [ComisionesServicio],
})
export class ComisionesModule {}
