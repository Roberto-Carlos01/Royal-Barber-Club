import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Atencion } from '../atenciones/entidades/atencion.entidad';
import { Venta } from '../ventas/entidades/venta.entidad';
import { MovimientoCaja } from '../cajas/entidades/movimiento-caja.entidad';
import { SincronizacionServicio } from './sincronizacion.servicio';
import { SincronizacionControlador } from './sincronizacion.controlador';

@Module({
  imports: [TypeOrmModule.forFeature([Atencion, Venta, MovimientoCaja])],
  controllers: [SincronizacionControlador],
  providers: [SincronizacionServicio],
})
export class SincronizacionModule {}
