import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { PagosServicio } from './pagos.servicio';
import { ConfirmarPagoDto, FiltroPagosDto, RechazarPagoDto } from './dto/pago.dto';

@ApiTags('Pagos')
@ApiBearerAuth()
@Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
@Controller('pagos')
export class PagosControlador {
  constructor(private readonly servicio: PagosServicio) {}

  @Get()
  listar(@Query() filtro: FiltroPagosDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Get('referencia/:codigo')
  porReferencia(@Param('codigo') codigo: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.obtenerPorReferencia(codigo, usuario);
  }

  @Patch(':id/confirmar')
  confirmar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ConfirmarPagoDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.confirmar(id, dto, usuario);
  }

  @Patch(':id/rechazar')
  rechazar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RechazarPagoDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.rechazar(id, dto.motivo, usuario);
  }
}
