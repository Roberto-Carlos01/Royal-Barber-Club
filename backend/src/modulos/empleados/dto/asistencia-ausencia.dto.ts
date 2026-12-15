import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { TipoAusencia } from '../../../comun/enumeraciones/empleado.enum';
import { FiltroPeriodoDto } from '../../../comun/dto/paginacion.dto';

export class FiltroAsistenciaDto extends FiltroPeriodoDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  empleadoId?: string;
}

export class RegistrarAsistenciaManualDto {
  @ApiProperty()
  @IsUUID()
  empleadoId: string;
}

export class CrearAusenciaDto {
  @ApiProperty()
  @IsUUID()
  empleadoId: string;

  @ApiProperty({ enum: TipoAusencia })
  @IsEnum(TipoAusencia)
  tipo: TipoAusencia;

  @ApiProperty({ example: '2026-10-01' })
  @IsDateString()
  fechaInicio: string;

  @ApiProperty({ example: '2026-10-05' })
  @IsDateString()
  fechaFin: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  motivo?: string;
}

export class ActualizarAusenciaDto extends PartialType(CrearAusenciaDto) {}

export class FiltroAusenciaDto extends FiltroAsistenciaDto {
  @ApiPropertyOptional({ enum: TipoAusencia })
  @IsOptional()
  @IsEnum(TipoAusencia)
  tipo?: TipoAusencia;
}
