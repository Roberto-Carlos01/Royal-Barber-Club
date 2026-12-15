import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';
import { MetodoPago, TipoMovimientoCaja } from '../../../comun/enumeraciones/finanzas.enum';
import { FiltroPeriodoDto } from '../../../comun/dto/paginacion.dto';

export class AbrirCajaDto {
  @ApiProperty()
  @IsUUID()
  sucursalId: string;

  @ApiProperty({ example: 100 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  montoInicial: number;
}

export class CrearMovimientoCajaDto {
  @ApiProperty({ enum: TipoMovimientoCaja })
  @IsEnum(TipoMovimientoCaja)
  tipo: TipoMovimientoCaja;

  @ApiProperty({ example: 'Compra de insumos de limpieza' })
  @IsString()
  @MaxLength(200)
  concepto: string;

  @ApiProperty({ example: 25.5 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  monto: number;

  @ApiProperty({ enum: MetodoPago })
  @IsEnum(MetodoPago)
  metodo: MetodoPago;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  idLocal?: string;
}

export class CerrarCajaDto {
  @ApiProperty({ example: 850 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  montoContado: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  observaciones?: string;
}

export class ConsultaCajaActualDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sucursalId?: string;
}

export class FiltroCajasDto extends FiltroPeriodoDto {}
