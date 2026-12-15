import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from './entidades/usuario.entidad';
import { TokenUsuario } from './entidades/token-usuario.entidad';
import { UsuariosServicio } from './usuarios.servicio';
import { UsuariosControlador } from './usuarios.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Usuario, TokenUsuario])],
  controllers: [UsuariosControlador],
  providers: [UsuariosServicio],
  exports: [UsuariosServicio, TypeOrmModule],
})
export class UsuariosModule {}
