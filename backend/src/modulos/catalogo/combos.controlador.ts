import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { Publico } from '../../comun/decoradores/publico.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { CatalogoServicio } from './catalogo.servicio';
import { ActualizarComboDto, CrearComboDto, FiltroCatalogoDto } from './dto/catalogo.dto';

@ApiTags('Combos y promociones')
@ApiBearerAuth()
@Controller('combos')
export class CombosControlador {
  constructor(private readonly catalogo: CatalogoServicio) {}

  @Publico()
  @Get()
  listar(@Query() filtro: FiltroCatalogoDto) {
    return this.catalogo.listarCombos(filtro);
  }

  @Publico()
  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalogo.obtenerCombo(id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post()
  crear(@Body() dto: CrearComboDto) {
    return this.catalogo.crearCombo(dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Patch(':id')
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarComboDto) {
    return this.catalogo.actualizarCombo(id, dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Delete(':id')
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalogo.eliminarCombo(id);
  }
}
