import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Caja } from './entidades/caja.entidad';
import { MovimientoCaja } from './entidades/movimiento-caja.entidad';
import { CajasServicio } from './cajas.servicio';
import { CajasControlador } from './cajas.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Caja, MovimientoCaja])],
  controllers: [CajasControlador],
  providers: [CajasServicio],
  exports: [CajasServicio],
})
export class CajasModule {}
