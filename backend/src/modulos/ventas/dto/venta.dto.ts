import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsEnum, IsInt, IsOptional, IsUUID, Max, Min, ValidateNested } from 'class-validator';
import { MetodoPago } from '../../../comun/enumeraciones/finanzas.enum';
import { FiltroPeriodoDto } from '../../../comun/dto/paginacion.dto';

export class ItemVentaDto {
  @ApiProperty()
  @IsUUID()
  productoId: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  cantidad: number;
}

export class CrearVentaDto {
  @ApiProperty()
  @IsUUID()
  sucursalId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  clienteId?: string;

  @ApiProperty({ type: [ItemVentaDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemVentaDto)
  productos: ItemVentaDto[];

  @ApiProperty({ enum: MetodoPago })
  @IsEnum(MetodoPago)
  metodo: MetodoPago;

  @ApiPropertyOptional({ description: 'Identificador generado sin conexión para sincronización idempotente' })
  @IsOptional()
  @IsUUID()
  idLocal?: string;
}

export class FiltroVentasDto extends FiltroPeriodoDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  vendedorId?: string;
}
