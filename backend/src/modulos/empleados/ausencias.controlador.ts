import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { AusenciasServicio } from './ausencias.servicio';
import { ActualizarAusenciaDto, CrearAusenciaDto, FiltroAusenciaDto } from './dto/asistencia-ausencia.dto';

@ApiTags('Ausencias')
@ApiBearerAuth()
@Controller('ausencias')
export class AusenciasControlador {
  constructor(private readonly servicio: AusenciasServicio) {}

  @Roles(...ROLES_INTERNOS)
  @Get()
  listar(@Query() filtro: FiltroAusenciaDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post()
  crear(@Body() dto: CrearAusenciaDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.crear(dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch(':id')
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarAusenciaDto,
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
