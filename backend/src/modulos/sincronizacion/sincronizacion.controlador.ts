import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { SincronizacionServicio } from './sincronizacion.servicio';
import { LoteSincronizacionDto } from './dto/sincronizacion.dto';

@ApiTags('Sincronización sin conexión')
@ApiBearerAuth()
@Roles(...ROLES_INTERNOS)
@Controller('sincronizacion')
export class SincronizacionControlador {
  constructor(private readonly servicio: SincronizacionServicio) {}

  @Post('lote')
  @HttpCode(HttpStatus.OK)
  sincronizar(@Body() dto: LoteSincronizacionDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.procesarLote(dto.operaciones, usuario);
  }
}
