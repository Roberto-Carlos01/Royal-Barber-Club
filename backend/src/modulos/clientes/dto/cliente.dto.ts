import { ApiProperty, ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';
import { PaginacionDto } from '../../../comun/dto/paginacion.dto';

export class CrearClienteDto {
  @ApiProperty({ example: 'Luis Fernández Choque' })
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  nombreCompleto: string;

  @ApiPropertyOptional({ example: '7654321 LP' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  ci?: string;

  @ApiPropertyOptional({ example: '76543210' })
  @IsOptional()
  @Matches(/^[0-9+ ]{7,20}$/, { message: 'El teléfono no es válido' })
  telefono?: string;

  @ApiPropertyOptional({ example: 'Comerciante' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  oficio?: string;

  @ApiPropertyOptional({ example: '1990-06-15' })
  @IsOptional()
  @IsDateString()
  fechaNacimiento?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  barberoPreferidoId?: string;
}

export class ActualizarClienteDto extends PartialType(CrearClienteDto) {}

export class ActualizarPerfilClienteDto extends PartialType(
  PickType(CrearClienteDto, ['nombreCompleto', 'ci', 'telefono', 'oficio', 'fechaNacimiento', 'barberoPreferidoId'] as const),
) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  aceptaPromociones?: boolean;
}

export class FiltroClientesDto extends PaginacionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  soloFrecuentes?: boolean;
}

export class CanjearPuntosDto {
  @ApiProperty({ example: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  puntos: number;

  @ApiProperty({ example: 'Canje por descuento' })
  @IsString()
  @MaxLength(200)
  descripcion: string;
}
