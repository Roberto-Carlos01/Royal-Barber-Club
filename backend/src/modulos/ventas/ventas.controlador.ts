import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { VentasServicio } from './ventas.servicio';
import { CrearVentaDto, FiltroVentasDto } from './dto/venta.dto';

@ApiTags('Ventas')
@ApiBearerAuth()
@Roles(...ROLES_INTERNOS)
@Controller('ventas')
export class VentasControlador {
  constructor(private readonly servicio: VentasServicio) {}

  @Post()
  crear(@Body() dto: CrearVentaDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.crear(dto, usuario);
  }

  @Get()
  listar(@Query() filtro: FiltroVentasDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.obtener(id);
  }
}
