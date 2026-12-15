import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfiguracionNegocio } from './entidades/configuracion-negocio.entidad';
import { ConfiguracionNegocioServicio } from './configuracion-negocio.servicio';
import { ConfiguracionNegocioControlador } from './configuracion-negocio.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([ConfiguracionNegocio])],
  controllers: [ConfiguracionNegocioControlador],
  providers: [ConfiguracionNegocioServicio],
  exports: [ConfiguracionNegocioServicio],
})
export class ConfiguracionNegocioModule {}
