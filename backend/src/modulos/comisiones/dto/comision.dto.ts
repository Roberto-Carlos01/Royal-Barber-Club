import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsOptional, IsUUID } from 'class-validator';
import { FiltroPeriodoDto } from '../../../comun/dto/paginacion.dto';

export class FiltroComisionesDto extends FiltroPeriodoDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  empleadoId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  soloPendientes?: boolean;
}

export class CrearLiquidacionDto {
  @ApiProperty()
  @IsUUID()
  empleadoId: string;

  @ApiProperty({ example: '2026-09-01' })
  @IsDateString()
  periodoInicio: string;

  @ApiProperty({ example: '2026-09-30' })
  @IsDateString()
  periodoFin: string;
}
