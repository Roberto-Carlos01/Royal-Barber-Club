import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { ComisionesServicio } from './comisiones.servicio';
import { CrearLiquidacionDto, FiltroComisionesDto } from './dto/comision.dto';

@ApiTags('Comisiones')
@ApiBearerAuth()
@Roles(...ROLES_INTERNOS)
@Controller('comisiones')
export class ComisionesControlador {
  constructor(private readonly servicio: ComisionesServicio) {}

  @Get()
  listar(@Query() filtro: FiltroComisionesDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Get('mias')
  mias(@Query() filtro: FiltroComisionesDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar({ ...filtro, empleadoId: usuario.empleadoId ?? undefined } as FiltroComisionesDto, usuario);
  }

  @Get('resumen')
  resumen(@Query() filtro: FiltroComisionesDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.resumenPorEmpleado(filtro, usuario);
  }

  @Get('liquidaciones')
  liquidaciones(@Query() filtro: FiltroComisionesDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listarLiquidaciones(filtro, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post('liquidaciones')
  liquidar(@Body() dto: CrearLiquidacionDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.crearLiquidacion(dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch('liquidaciones/:id/pagar')
  pagar(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.pagarLiquidacion(id, usuario);
  }
}
