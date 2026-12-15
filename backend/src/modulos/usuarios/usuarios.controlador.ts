import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { UsuariosServicio } from './usuarios.servicio';
import { FiltroUsuariosDto } from './dto/filtro-usuarios.dto';
import { CambiarEstadoUsuarioDto } from './dto/cambiar-estado-usuario.dto';

@ApiTags('Usuarios')
@ApiBearerAuth()
@Roles(Rol.ADMINISTRADOR)
@Controller('usuarios')
export class UsuariosControlador {
  constructor(private readonly servicio: UsuariosServicio) {}

  @Get()
  listar(@Query() filtro: FiltroUsuariosDto) {
    return this.servicio.listar(filtro);
  }

  @Patch(':id/estado')
  cambiarEstado(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CambiarEstadoUsuarioDto) {
    return this.servicio.cambiarEstado(id, dto.activo);
  }
}
