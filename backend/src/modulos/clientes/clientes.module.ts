import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cliente } from './entidades/cliente.entidad';
import { MovimientoPuntos } from './entidades/movimiento-puntos.entidad';
import { Atencion } from '../atenciones/entidades/atencion.entidad';
import { ClientesServicio } from './clientes.servicio';
import { FidelidadServicio } from './fidelidad.servicio';
import { ClientesControlador } from './clientes.controlador';
import { PortalClienteControlador } from './portal-cliente.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Cliente, MovimientoPuntos, Atencion])],
  controllers: [ClientesControlador, PortalClienteControlador],
  providers: [ClientesServicio, FidelidadServicio],
  exports: [ClientesServicio, FidelidadServicio],
})
export class ClientesModule {}
