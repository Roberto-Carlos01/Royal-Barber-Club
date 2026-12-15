import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { MarcasProductosServicio } from './marcas-productos.servicio';
import { ActualizarProductoDto, CrearProductoDto, FiltroProductosDto } from './dto/inventario.dto';

@ApiTags('Productos')
@ApiBearerAuth()
@Controller('productos')
export class ProductosControlador {
  constructor(private readonly servicio: MarcasProductosServicio) {}

  @Roles(...ROLES_INTERNOS)
  @Get()
  listar(@Query() filtro: FiltroProductosDto) {
    return this.servicio.listarProductos(filtro);
  }

  @Roles(...ROLES_INTERNOS)
  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.obtenerProducto(id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post()
  crear(@Body() dto: CrearProductoDto) {
    return this.servicio.crearProducto(dto);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch(':id')
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarProductoDto) {
    return this.servicio.actualizarProducto(id, dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Delete(':id')
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.eliminarProducto(id);
  }
}
