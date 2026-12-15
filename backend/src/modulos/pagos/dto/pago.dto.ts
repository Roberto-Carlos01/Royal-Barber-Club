import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { EstadoPago, MetodoPago, TipoPago } from '../../../comun/enumeraciones/finanzas.enum';
import { FiltroPeriodoDto } from '../../../comun/dto/paginacion.dto';

export class FiltroPagosDto extends FiltroPeriodoDto {
  @ApiPropertyOptional({ enum: EstadoPago })
  @IsOptional()
  @IsEnum(EstadoPago)
  estado?: EstadoPago;

  @ApiPropertyOptional({ enum: TipoPago })
  @IsOptional()
  @IsEnum(TipoPago)
  tipo?: TipoPago;

  @ApiPropertyOptional({ enum: MetodoPago })
  @IsOptional()
  @IsEnum(MetodoPago)
  metodo?: MetodoPago;
}

export class RechazarPagoDto {
  @ApiProperty({ example: 'No se encontró la transferencia' })
  @IsString()
  @MaxLength(300)
  motivo: string;
}

export class ConfirmarPagoDto {
  @ApiPropertyOptional({ example: 'Comprobante verificado en banca móvil' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  observacion?: string;
}
