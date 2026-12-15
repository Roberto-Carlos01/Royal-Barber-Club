import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { AtencionesServicio } from './atenciones.servicio';
import {
  ActualizarAtencionDto,
  CobrarAtencionDto,
  CrearAtencionDto,
  FiltroAtencionesDto,
  ValorarAtencionDto,
} from './dto/atencion.dto';

@ApiTags('Atenciones')
@ApiBearerAuth()
@Controller('atenciones')
export class AtencionesControlador {
  constructor(private readonly servicio: AtencionesServicio) {}

  @Roles(...ROLES_INTERNOS)
  @Post()
  crear(@Body() dto: CrearAtencionDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.crear(dto, usuario);
  }

  @Roles(...ROLES_INTERNOS)
  @Get()
  listar(@Query() filtro: FiltroAtencionesDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Roles(...ROLES_INTERNOS)
  @Get('mias')
  mias(@Query() filtro: FiltroAtencionesDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar({ ...filtro, barberoId: usuario.empleadoId ?? undefined } as FiltroAtencionesDto, usuario);
  }

  @Roles(...ROLES_INTERNOS)
  @Get('valoraciones')
  valoraciones(@Query() filtro: FiltroAtencionesDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listarValoraciones(filtro, usuario);
  }

  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.obtener(id, usuario);
  }

  @Roles(...ROLES_INTERNOS)
  @Patch(':id')
  actualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarAtencionDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.servicio.actualizar(id, dto, usuario);
  }

  @Roles(...ROLES_INTERNOS)
  @Patch(':id/finalizar')
  finalizar(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.finalizar(id, usuario);
  }

  @Roles(...ROLES_INTERNOS)
  @Post(':id/cobrar')
  cobrar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CobrarAtencionDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.cobrar(id, dto, usuario);
  }

  @Roles(Rol.CLIENTE)
  @Post(':id/valoracion')
  valorar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ValorarAtencionDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.valorar(id, dto, usuario);
  }
}
