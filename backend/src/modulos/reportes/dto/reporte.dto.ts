import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsUUID } from 'class-validator';

export class FiltroReporteDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sucursalId?: string;

  @ApiProperty({ example: '2026-09-01' })
  @IsDateString()
  desde: string;

  @ApiProperty({ example: '2026-09-30' })
  @IsDateString()
  hasta: string;

  @ApiPropertyOptional({ enum: ['DIA', 'SEMANA', 'MES'], default: 'SEMANA' })
  @IsOptional()
  @IsIn(['DIA', 'SEMANA', 'MES'])
  agrupacion: 'DIA' | 'SEMANA' | 'MES' = 'SEMANA';

  @ApiPropertyOptional({ enum: ['json', 'csv'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'csv'])
  formato: 'json' | 'csv' = 'json';
}

export class FiltroPanelDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sucursalId?: string;
}
