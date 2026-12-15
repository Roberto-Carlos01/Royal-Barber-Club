import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginacionDto } from '../../../comun/dto/paginacion.dto';
import { Rol } from '../../../comun/enumeraciones/rol.enum';

export class FiltroUsuariosDto extends PaginacionDto {
  @ApiPropertyOptional({ enum: Rol })
  @IsOptional()
  @IsEnum(Rol)
  rol?: Rol;
}
