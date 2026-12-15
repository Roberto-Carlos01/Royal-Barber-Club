import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsDateString, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

const comoArreglo = ({ value }: { value: unknown }) =>
  value === undefined || value === '' ? undefined : Array.isArray(value) ? value : String(value).split(',');

export class ConsultaDisponibilidadDto {
  @ApiProperty()
  @IsUUID()
  sucursalId: string;

  @ApiProperty({ example: '2026-10-10' })
  @IsDateString()
  fecha: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(comoArreglo)
  @IsArray()
  @IsUUID('all', { each: true })
  serviciosIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(comoArreglo)
  @IsArray()
  @IsUUID('all', { each: true })
  combosIds?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  barberoId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  excluirCitaId?: string;
}

export class ConsultaCalendarioDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sucursalId?: string;

  @ApiProperty()
  @IsDateString()
  desde: string;

  @ApiProperty()
  @IsDateString()
  hasta: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  barberoId?: string;
}

export class CrearBloqueoDto {
  @ApiProperty()
  @IsUUID()
  sucursalId: string;

  @ApiPropertyOptional({ description: 'Si se omite, el bloqueo aplica a toda la sucursal' })
  @IsOptional()
  @IsUUID()
  empleadoId?: string;

  @ApiProperty({ example: '2026-10-10T13:00:00-04:00' })
  @IsDateString()
  inicio: string;

  @ApiProperty({ example: '2026-10-10T14:00:00-04:00' })
  @IsDateString()
  fin: string;

  @ApiProperty({ example: 'Descanso de almuerzo' })
  @IsString()
  @MaxLength(200)
  motivo: string;
}

export class ActualizarBloqueoDto extends PartialType(CrearBloqueoDto) {}
