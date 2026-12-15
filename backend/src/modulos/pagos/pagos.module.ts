import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pago } from './entidades/pago.entidad';
import { PagosServicio } from './pagos.servicio';
import { PagosControlador } from './pagos.controlador';
import { PROVEEDOR_PAGO } from './proveedores/proveedor-pago.interface';
import { QrManualProveedor } from './proveedores/qr-manual.proveedor';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Pago])],
  controllers: [PagosControlador],
  providers: [PagosServicio, { provide: PROVEEDOR_PAGO, useClass: QrManualProveedor }],
  exports: [PagosServicio],
})
export class PagosModule {}
