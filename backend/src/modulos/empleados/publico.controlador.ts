import { Controller, Get, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { Publico } from '../../comun/decoradores/publico.decorador';
import { EmpleadosServicio } from './empleados.servicio';

@ApiTags('Público')
@Controller('publico')
export class PublicoControlador {
  constructor(private readonly empleados: EmpleadosServicio) {}

  @Publico()
  @Get('barberos')
  @ApiQuery({ name: 'sucursalId', required: false })
  barberos(@Query('sucursalId') sucursalId?: string) {
    return this.empleados.listarBarberosPublicos(sucursalId || undefined);
  }
}
