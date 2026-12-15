import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Venta } from './entidades/venta.entidad';
import { DetalleVenta } from './entidades/detalle-venta.entidad';
import { VentasServicio } from './ventas.servicio';
import { VentasControlador } from './ventas.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Venta, DetalleVenta])],
  controllers: [VentasControlador],
  providers: [VentasServicio],
  exports: [VentasServicio],
})
export class VentasModule {}
