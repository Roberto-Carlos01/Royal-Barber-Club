import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { EstadoAtencion } from '../../../comun/enumeraciones/agenda.enum';
import { MetodoPago } from '../../../comun/enumeraciones/finanzas.enum';
import { FiltroPeriodoDto } from '../../../comun/dto/paginacion.dto';
import { ItemVentaDto } from '../../ventas/dto/venta.dto';

export class CrearAtencionDto {
  @ApiPropertyOptional({ description: 'Cita previa vinculada' })
  @IsOptional()
  @IsUUID()
  citaId?: string;

  @ApiPropertyOptional({ description: 'Cliente registrado' })
  @IsOptional()
  @IsUUID()
  clienteId?: string;

  @ApiPropertyOptional({ description: 'Nombre del cliente sin cuenta (walk-in)' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombreClienteLibre?: string;

  @ApiPropertyOptional({ description: 'Solo administrador o encargado: barbero que atiende' })
  @IsOptional()
  @IsUUID()
  barberoId?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviciosIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  combosIds?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  detalles?: string;

  @ApiPropertyOptional({ description: 'UUID generado en el cliente para registros sin conexión' })
  @IsOptional()
  @IsUUID()
  idLocal?: string;
}

export class ActualizarAtencionDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviciosIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  combosIds?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  detalles?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  clienteId?: string;
}

export class CobrarAtencionDto {
  @ApiProperty({ enum: MetodoPago })
  @IsEnum(MetodoPago)
  metodo: MetodoPago;

  @ApiPropertyOptional({ description: 'Puntos de fidelidad a canjear como descuento' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  puntosCanje?: number;

  @ApiPropertyOptional({ type: [ItemVentaDto], description: 'Productos vendidos junto con la atención' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemVentaDto)
  productos?: ItemVentaDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  idLocal?: string;
}

export class ValorarAtencionDto {
  @ApiProperty({ minimum: 1, maximum: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  puntuacion: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  comentario?: string;
}

export class FiltroAtencionesDto extends FiltroPeriodoDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  barberoId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  clienteId?: string;

  @ApiPropertyOptional({ enum: EstadoAtencion })
  @IsOptional()
  @IsEnum(EstadoAtencion)
  estado?: EstadoAtencion;
}
