import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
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
import { TipoMovimientoInventario } from '../../../comun/enumeraciones/finanzas.enum';
import { FiltroPeriodoDto, PaginacionDto } from '../../../comun/dto/paginacion.dto';

export class CrearMarcaDto {
  @ApiProperty({ example: 'OLEUNBEATY' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional({ example: 'Representante comercial' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  contacto?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefono?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  correo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;
}

export class ActualizarMarcaDto extends PartialType(CrearMarcaDto) {}

export class CrearSeminarioDto {
  @ApiProperty({ example: 'Coloración profesional' })
  @IsString()
  @MaxLength(200)
  titulo: string;

  @ApiProperty({ example: '2026-11-05' })
  @IsDateString()
  fecha: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;
}

export class CrearProductoDto {
  @ApiProperty({ example: 'Cera mate 100g' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  nombre: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'CER-100' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  codigo?: string;

  @ApiProperty({ example: 65 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  precioVenta: number;

  @ApiProperty({ example: 40 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costo: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  marcaId?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  controlaVencimiento?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class ActualizarProductoDto extends PartialType(CrearProductoDto) {}

export class FiltroProductosDto extends PaginacionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  marcaId?: string;
}

export class FiltroStockDto extends PaginacionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sucursalId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  bajoStock?: boolean;
}

export class ActualizarStockMinimoDto {
  @ApiProperty()
  @IsUUID()
  sucursalId: string;

  @ApiProperty({ example: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockMinimo: number;
}

export class CrearMovimientoInventarioDto {
  @ApiProperty()
  @IsUUID()
  productoId: string;

  @ApiProperty()
  @IsUUID()
  sucursalId: string;

  @ApiProperty({ enum: TipoMovimientoInventario })
  @IsEnum(TipoMovimientoInventario)
  tipo: TipoMovimientoInventario;

  @ApiProperty({ description: 'En AJUSTE representa el nuevo stock físico contado' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  cantidad: number;

  @ApiProperty({ example: 'Compra a proveedor' })
  @IsString()
  @MaxLength(200)
  motivo: string;

  @ApiPropertyOptional({ example: '2027-03-01' })
  @IsOptional()
  @IsDateString()
  fechaVencimiento?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sucursalDestinoId?: string;
}

export class FiltroMovimientosDto extends FiltroPeriodoDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  productoId?: string;

  @ApiPropertyOptional({ enum: TipoMovimientoInventario })
  @IsOptional()
  @IsEnum(TipoMovimientoInventario)
  tipo?: TipoMovimientoInventario;
}

export class ConsultaVencimientoDto {
  @ApiPropertyOptional({ default: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  dias: number = 30;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sucursalId?: string;
}
