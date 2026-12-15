import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Servicio } from './entidades/servicio.entidad';
import { Combo } from './entidades/combo.entidad';
import { CatalogoServicio } from './catalogo.servicio';
import { ServiciosControlador } from './servicios.controlador';
import { CombosControlador } from './combos.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Servicio, Combo])],
  controllers: [ServiciosControlador, CombosControlador],
  providers: [CatalogoServicio],
  exports: [CatalogoServicio],
})
export class CatalogoModule {}
