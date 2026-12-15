import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsDateString, IsIn, IsObject, IsOptional, IsUUID, ValidateNested } from 'class-validator';

export const TIPOS_OPERACION = ['ATENCION', 'VENTA', 'MOVIMIENTO_CAJA'] as const;
export type TipoOperacion = (typeof TIPOS_OPERACION)[number];

export class OperacionSincronizacionDto {
  @ApiProperty()
  @IsUUID()
  idLocal: string;

  @ApiProperty({ enum: TIPOS_OPERACION })
  @IsIn(TIPOS_OPERACION)
  tipo: TipoOperacion;

  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  datos: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  creadoEn?: string;
}

export class LoteSincronizacionDto {
  @ApiProperty({ type: [OperacionSincronizacionDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => OperacionSincronizacionDto)
  operaciones: OperacionSincronizacionDto[];
}

export interface ResultadoOperacion {
  idLocal: string;
  estado: 'OK' | 'DUPLICADO' | 'ERROR';
  idServidor?: string;
  error?: string;
}
