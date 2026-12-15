import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { AuditoriaServicio } from './auditoria.servicio';
import { FiltroAuditoriaDto } from './dto/filtro-auditoria.dto';

@ApiTags('Auditoría')
@ApiBearerAuth()
@Controller('auditoria')
export class AuditoriaControlador {
  constructor(private readonly servicio: AuditoriaServicio) {}

  @Get()
  @Roles(Rol.ADMINISTRADOR)
  listar(@Query() filtro: FiltroAuditoriaDto) {
    return this.servicio.listar(filtro);
  }
}
