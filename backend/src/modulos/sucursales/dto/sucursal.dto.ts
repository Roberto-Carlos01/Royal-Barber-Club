import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

const PATRON_HORA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export class CrearSucursalDto {
  @ApiProperty({ example: 'Senkata' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  nombre: string;

  @ApiProperty({ example: 'Av. 6 de Marzo, Senkata, El Alto' })
  @IsString()
  @MaxLength(200)
  direccion: string;

  @ApiPropertyOptional({ example: '71234567' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefono?: string;
}

export class ActualizarSucursalDto extends PartialType(CrearSucursalDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}

export class HorarioDto {
  @ApiProperty({ minimum: 0, maximum: 6, description: '0 = domingo, 6 = sábado' })
  @IsInt()
  @Min(0)
  @Max(6)
  diaSemana: number;

  @ApiProperty({ example: '09:00' })
  @Matches(PATRON_HORA, { message: 'Formato de hora inválido (HH:mm)' })
  horaApertura: string;

  @ApiProperty({ example: '20:00' })
  @Matches(PATRON_HORA, { message: 'Formato de hora inválido (HH:mm)' })
  horaCierre: string;
}

export class ActualizarHorariosDto {
  @ApiProperty({ type: [HorarioDto] })
  @IsArray()
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => HorarioDto)
  horarios: HorarioDto[];
}

export { PATRON_HORA };
