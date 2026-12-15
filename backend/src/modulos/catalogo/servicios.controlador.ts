import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { Publico } from '../../comun/decoradores/publico.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { CatalogoServicio } from './catalogo.servicio';
import { ActualizarServicioDto, CrearServicioDto, FiltroCatalogoDto, SeleccionCatalogoDto } from './dto/catalogo.dto';

@ApiTags('Servicios')
@ApiBearerAuth()
@Controller('servicios')
export class ServiciosControlador {
  constructor(private readonly catalogo: CatalogoServicio) {}

  @Publico()
  @Get()
  listar(@Query() filtro: FiltroCatalogoDto) {
    return this.catalogo.listarServicios(filtro);
  }

  @Publico()
  @Post('cotizar')
  cotizar(@Body() dto: SeleccionCatalogoDto) {
    return this.catalogo.cotizar(dto.serviciosIds, dto.combosIds);
  }

  @Publico()
  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalogo.obtenerServicio(id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post()
  crear(@Body() dto: CrearServicioDto) {
    return this.catalogo.crearServicio(dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Patch(':id')
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarServicioDto) {
    return this.catalogo.actualizarServicio(id, dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Delete(':id')
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalogo.eliminarServicio(id);
  }
}
