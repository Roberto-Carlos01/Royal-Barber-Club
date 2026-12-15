import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { CajasServicio } from './cajas.servicio';
import { AbrirCajaDto, CerrarCajaDto, ConsultaCajaActualDto, CrearMovimientoCajaDto, FiltroCajasDto } from './dto/caja.dto';

@ApiTags('Cajas')
@ApiBearerAuth()
@Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
@Controller('cajas')
export class CajasControlador {
  constructor(private readonly servicio: CajasServicio) {}

  @Get()
  listar(@Query() filtro: FiltroCajasDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Get('resumen')
  resumen(@Query() filtro: FiltroCajasDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.resumenPeriodo(filtro, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO, Rol.BARBERO)
  @Get('actual')
  actual(@Query() consulta: ConsultaCajaActualDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.actual(usuario, consulta.sucursalId);
  }

  @Get(':id')
  detalle(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.detalle(id, usuario);
  }

  @Post('abrir')
  abrir(@Body() dto: AbrirCajaDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.abrir(dto, usuario);
  }

  @Post(':id/movimientos')
  movimiento(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CrearMovimientoCajaDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.servicio.crearMovimientoManual(id, dto, usuario);
  }

  @Post(':id/cerrar')
  cerrar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CerrarCajaDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.cerrar(id, dto, usuario);
  }
}
