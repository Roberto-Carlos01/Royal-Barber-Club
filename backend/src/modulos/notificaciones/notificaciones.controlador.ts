import { Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { PaginacionDto } from '../../comun/dto/paginacion.dto';
import { NotificacionesServicio } from './notificaciones.servicio';

@ApiTags('Notificaciones')
@ApiBearerAuth()
@Controller('mi/notificaciones')
export class NotificacionesControlador {
  constructor(private readonly servicio: NotificacionesServicio) {}

  @Get()
  listar(@UsuarioActual() usuario: UsuarioSesion, @Query() filtro: PaginacionDto) {
    return this.servicio.listarDeUsuario(usuario.id, filtro);
  }

  @Patch('leidas')
  marcarTodas(@UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.marcarTodasLeidas(usuario.id);
  }

  @Patch(':id/leida')
  marcarLeida(@UsuarioActual() usuario: UsuarioSesion, @Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.marcarLeida(usuario.id, id);
  }
}
