import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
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

  @ApiPropertyOptional({ enum: ['ACCESOS', 'INGRESO', 'SALIDA', 'INGRESO_FALLIDO', 'ACCION'] })
  @IsOptional()
  @IsIn(['ACCESOS', 'INGRESO', 'SALIDA', 'INGRESO_FALLIDO', 'ACCION'])
  tipoEvento?: 'ACCESOS' | 'INGRESO' | 'SALIDA' | 'INGRESO_FALLIDO' | 'ACCION';
}
