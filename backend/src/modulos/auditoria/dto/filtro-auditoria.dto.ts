import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';
import { FiltroPeriodoDto } from '../../../comun/dto/paginacion.dto';

export class FiltroAuditoriaDto extends FiltroPeriodoDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entidad?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  usuarioId?: string;
}
