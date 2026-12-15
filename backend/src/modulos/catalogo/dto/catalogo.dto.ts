import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { EstadoCombo } from '../../../comun/enumeraciones/agenda.enum';
import { PaginacionDto } from '../../../comun/dto/paginacion.dto';

export class CrearServicioDto {
  @ApiProperty({ example: 'Corte clásico' })
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'Cortes' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  categoria?: string;

  @ApiProperty({ example: 35 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precio: number;

  @ApiProperty({ example: 30 })
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(480)
  duracionMinutos: number;

  @ApiProperty({ default: false })
  @IsBoolean()
  usaProductos: boolean;

  @ApiPropertyOptional({ description: 'Sobrescribe el porcentaje de comisión por defecto' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  porcentajeComision?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class ActualizarServicioDto extends PartialType(CrearServicioDto) {}

export class CrearComboDto {
  @ApiProperty({ example: 'Corte + Barba' })
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(2, { message: 'Un combo debe incluir al menos dos servicios' })
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviciosIds: string[];

  @ApiProperty({ example: 15 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  porcentajeDescuento: number;

  @ApiProperty({ enum: EstadoCombo })
  @IsEnum(EstadoCombo)
  estado: EstadoCombo;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  fechaFin?: string;
}

export class ActualizarComboDto extends PartialType(CrearComboDto) {}

export class FiltroCatalogoDto extends PaginacionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  soloActivos?: boolean;
}

export class SeleccionCatalogoDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  serviciosIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  combosIds?: string[];
}
