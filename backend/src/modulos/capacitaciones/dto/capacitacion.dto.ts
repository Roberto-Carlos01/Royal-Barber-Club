import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsBoolean, IsDateString, IsEnum, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { TipoCapacitacion } from '../../../comun/enumeraciones/empleado.enum';
import { FiltroPeriodoDto } from '../../../comun/dto/paginacion.dto';
import { PATRON_HORA } from '../../sucursales/dto/sucursal.dto';

export class CrearCapacitacionDto {
  @ApiProperty({ enum: TipoCapacitacion })
  @IsEnum(TipoCapacitacion)
  tipo: TipoCapacitacion;

  @ApiProperty({ example: 'Técnicas de degradado' })
  @IsString()
  @MaxLength(200)
  tematica: string;

  @ApiProperty({ example: '2026-10-15' })
  @IsDateString()
  fecha: string;

  @ApiProperty({ example: '09:00' })
  @Matches(PATRON_HORA)
  horaInicio: string;

  @ApiProperty({ example: '11:00' })
  @Matches(PATRON_HORA)
  horaFin: string;

  @ApiProperty({ example: 'Sucursal Senkata' })
  @IsString()
  @MaxLength(200)
  lugar: string;

  @ApiProperty({ example: 'Instructor OLEUNBEATY' })
  @IsString()
  @MaxLength(150)
  instructor: string;

  @ApiProperty()
  @IsUUID()
  sucursalId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  marcaId?: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  asistentesIds: string[];

  @ApiProperty({ default: true })
  @IsBoolean()
  bloquearAgenda: boolean;
}

export class ActualizarCapacitacionDto extends PartialType(CrearCapacitacionDto) {}

export class FiltroCapacitacionDto extends FiltroPeriodoDto {
  @ApiPropertyOptional({ enum: TipoCapacitacion })
  @IsOptional()
  @IsEnum(TipoCapacitacion)
  tipo?: TipoCapacitacion;
}
