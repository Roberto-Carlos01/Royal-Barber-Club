import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { InventarioServicio } from './inventario.servicio';
import {
  ActualizarStockMinimoDto,
  ConsultaVencimientoDto,
  CrearMovimientoInventarioDto,
  FiltroMovimientosDto,
  FiltroStockDto,
} from './dto/inventario.dto';

@ApiTags('Inventario')
@ApiBearerAuth()
@Controller('inventario')
export class InventarioControlador {
  constructor(private readonly servicio: InventarioServicio) {}

  @Roles(...ROLES_INTERNOS)
  @Get('stock')
  stock(@Query() filtro: FiltroStockDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listarStock(filtro, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch('stock/:productoId')
  stockMinimo(
    @Param('productoId', ParseUUIDPipe) productoId: string,
    @Body() dto: ActualizarStockMinimoDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.servicio.actualizarStockMinimo(productoId, dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post('movimientos')
  crearMovimiento(@Body() dto: CrearMovimientoInventarioDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.crearMovimiento(dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Get('movimientos')
  movimientos(@Query() filtro: FiltroMovimientosDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listarMovimientos(filtro, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Get('por-vencer')
  porVencer(@Query() consulta: ConsultaVencimientoDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.porVencer(consulta, usuario);
  }
}
