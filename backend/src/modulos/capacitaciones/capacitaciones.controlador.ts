import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { CapacitacionesServicio } from './capacitaciones.servicio';
import { ActualizarCapacitacionDto, CrearCapacitacionDto, FiltroCapacitacionDto } from './dto/capacitacion.dto';

@ApiTags('Capacitaciones y reuniones')
@ApiBearerAuth()
@Controller('capacitaciones')
export class CapacitacionesControlador {
  constructor(private readonly servicio: CapacitacionesServicio) {}

  @Roles(...ROLES_INTERNOS)
  @Get()
  listar(@Query() filtro: FiltroCapacitacionDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Roles(...ROLES_INTERNOS)
  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.obtener(id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post()
  crear(@Body() dto: CrearCapacitacionDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.crear(dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch(':id')
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarCapacitacionDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.servicio.actualizar(id, dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Delete(':id')
  eliminar(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.eliminar(id, usuario);
  }
}
