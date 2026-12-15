import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { Publico } from '../../comun/decoradores/publico.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { SucursalesServicio } from './sucursales.servicio';
import { ActualizarHorariosDto, ActualizarSucursalDto, CrearSucursalDto } from './dto/sucursal.dto';

@ApiTags('Sucursales')
@ApiBearerAuth()
@Controller('sucursales')
export class SucursalesControlador {
  constructor(private readonly servicio: SucursalesServicio) {}

  @Publico()
  @Get()
  listar() {
    return this.servicio.listar();
  }

  @Publico()
  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.obtener(id);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Post()
  crear(@Body() dto: CrearSucursalDto) {
    return this.servicio.crear(dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Patch(':id')
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarSucursalDto) {
    return this.servicio.actualizar(id, dto);
  }

  @Roles(Rol.ADMINISTRADOR)
  @Delete(':id')
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.eliminar(id);
  }

  @Publico()
  @Get(':id/horarios')
  async horarios(@Param('id', ParseUUIDPipe) id: string) {
    return (await this.servicio.obtener(id)).horarios;
  }

  @Roles(Rol.ADMINISTRADOR)
  @Put(':id/horarios')
  actualizarHorarios(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarHorariosDto) {
    return this.servicio.actualizarHorarios(id, dto);
  }
}
