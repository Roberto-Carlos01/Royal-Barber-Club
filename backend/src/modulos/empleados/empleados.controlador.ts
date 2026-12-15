import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query, UploadedFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { SubirImagen } from '../../comun/decoradores/subir-imagen.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { EmpleadosServicio } from './empleados.servicio';
import {
  ActualizarEmpleadoDto,
  ActualizarTurnosDto,
  CambiarEstadoEmpleadoDto,
  CrearEmpleadoDto,
  FiltroEmpleadosDto,
} from './dto/empleado.dto';

@ApiTags('Empleados')
@ApiBearerAuth()
@Controller('empleados')
export class EmpleadosControlador {
  constructor(private readonly servicio: EmpleadosServicio) {}

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Get()
  listar(@Query() filtro: FiltroEmpleadosDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO, Rol.BARBERO)
  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.obtener(id, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post()
  crear(@Body() dto: CrearEmpleadoDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.crear(dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch(':id')
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarEmpleadoDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.servicio.actualizar(id, dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Delete(':id')
  eliminar(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.eliminar(id, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post(':id/foto')
  @SubirImagen()
  subirFoto(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() archivo: Express.Multer.File,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.servicio.actualizarFoto(id, archivo, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch(':id/estado')
  cambiarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CambiarEstadoEmpleadoDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.servicio.cambiarEstado(id, dto.estado, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO, Rol.BARBERO)
  @Get(':id/turnos')
  async turnos(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return (await this.servicio.obtener(id, usuario)).turnos;
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Put(':id/turnos')
  actualizarTurnos(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarTurnosDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.servicio.actualizarTurnos(id, dto, usuario);
  }
}
