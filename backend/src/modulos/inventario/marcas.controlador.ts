import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { PaginacionDto } from '../../comun/dto/paginacion.dto';
import { MarcasProductosServicio } from './marcas-productos.servicio';
import { ActualizarMarcaDto, CrearMarcaDto, CrearSeminarioDto } from './dto/inventario.dto';

@ApiTags('Marcas')
@ApiBearerAuth()
@Controller('marcas')
export class MarcasControlador {
  constructor(private readonly servicio: MarcasProductosServicio) {}

  @Roles(...ROLES_INTERNOS)
  @Get()
  listar(@Query() filtro: PaginacionDto) {
    return this.servicio.listarMarcas(filtro);
  }

  @Roles(...ROLES_INTERNOS)
  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.obtenerMarca(id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post()
  crear(@Body() dto: CrearMarcaDto) {
    return this.servicio.crearMarca(dto);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch(':id')
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarMarcaDto) {
    return this.servicio.actualizarMarca(id, dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Delete(':id')
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.eliminarMarca(id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post(':id/seminarios')
  crearSeminario(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CrearSeminarioDto) {
    return this.servicio.crearSeminario(id, dto);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Delete(':id/seminarios/:seminarioId')
  eliminarSeminario(@Param('id', ParseUUIDPipe) id: string, @Param('seminarioId', ParseUUIDPipe) seminarioId: string) {
    return this.servicio.eliminarSeminario(id, seminarioId);
  }
}
