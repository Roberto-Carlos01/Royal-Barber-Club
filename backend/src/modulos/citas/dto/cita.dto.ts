import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayUnique, IsArray, IsBoolean, IsDateString, IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { EstadoCita } from '../../../comun/enumeraciones/agenda.enum';
import { FiltroPeriodoDto } from '../../../comun/dto/paginacion.dto';

export class CrearCitaDto {
  @ApiProperty()
  @IsUUID()
  sucursalId: string;

  @ApiPropertyOptional({ description: 'Si se omite, el sistema asigna el barbero disponible con menos carga' })
  @IsOptional()
  @IsUUID()
  barberoId?: string;

  @ApiProperty({ example: '2026-10-10T10:00:00-04:00' })
  @IsDateString()
  inicio: string;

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
  @MaxLength(500)
  detalles?: string;

  @ApiPropertyOptional({ description: 'Solo para personal: cliente para quien se reserva' })
  @IsOptional()
  @IsUUID()
  clienteId?: string;

  @ApiPropertyOptional({ description: 'Solo para personal: confirma la cita sin cobrar adelanto' })
  @IsOptional()
  @IsBoolean()
  sinAdelanto?: boolean;
}

export class ReprogramarCitaDto {
  @ApiProperty({ example: '2026-10-11T15:00:00-04:00' })
  @IsDateString()
  inicio: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  barberoId?: string;
}

export class CancelarCitaDto {
  @ApiProperty({ example: 'No podré asistir' })
  @IsString()
  @MaxLength(300)
  motivo: string;
}

export class FiltroCitasDto extends FiltroPeriodoDto {
  @ApiPropertyOptional({ enum: EstadoCita, isArray: true })
  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : String(value).split(',')))
  @IsArray()
  @IsEnum(EstadoCita, { each: true })
  estados?: EstadoCita[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  barberoId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  clienteId?: string;
}
