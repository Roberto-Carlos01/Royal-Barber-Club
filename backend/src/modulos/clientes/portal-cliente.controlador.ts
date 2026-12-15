import { Body, Controller, Delete, Get, Patch, Post, Query, UploadedFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { SubirImagen } from '../../comun/decoradores/subir-imagen.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { PaginacionDto } from '../../comun/dto/paginacion.dto';
import { ClientesServicio } from './clientes.servicio';
import { FidelidadServicio } from './fidelidad.servicio';
import { ActualizarPerfilClienteDto } from './dto/cliente.dto';

@ApiTags('Portal del cliente')
@ApiBearerAuth()
@Roles(Rol.CLIENTE)
@Controller('mi')
export class PortalClienteControlador {
  constructor(
    private readonly clientes: ClientesServicio,
    private readonly fidelidad: FidelidadServicio,
  ) {}

  @Get('perfil')
  perfil(@UsuarioActual() usuario: UsuarioSesion) {
    return this.clientes.obtenerPorUsuario(usuario.id);
  }

  @Patch('perfil')
  async actualizarPerfil(@UsuarioActual() usuario: UsuarioSesion, @Body() dto: ActualizarPerfilClienteDto) {
    const cliente = await this.clientes.obtenerPorUsuario(usuario.id);
    return this.clientes.actualizar(cliente.id, dto);
  }

  @Post('perfil/foto')
  @SubirImagen()
  async subirFoto(@UsuarioActual() usuario: UsuarioSesion, @UploadedFile() archivo: Express.Multer.File) {
    const cliente = await this.clientes.obtenerPorUsuario(usuario.id);
    return this.clientes.actualizarFoto(cliente.id, archivo);
  }

  @Get('historial')
  async historial(@UsuarioActual() usuario: UsuarioSesion, @Query() filtro: PaginacionDto) {
    const cliente = await this.clientes.obtenerPorUsuario(usuario.id);
    return this.clientes.historial(cliente.id, filtro);
  }

  @Get('puntos')
  async puntos(@UsuarioActual() usuario: UsuarioSesion) {
    const cliente = await this.clientes.obtenerPorUsuario(usuario.id);
    return this.fidelidad.estadoCuenta(cliente.id);
  }

  @Get('datos/exportar')
  exportar(@UsuarioActual() usuario: UsuarioSesion) {
    return this.clientes.exportarDatos(usuario.id);
  }

  @Delete('cuenta')
  eliminarCuenta(@UsuarioActual() usuario: UsuarioSesion) {
    return this.clientes.eliminarCuenta(usuario.id);
  }
}
