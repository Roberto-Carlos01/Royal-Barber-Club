import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CargoEmpleado, EstadoEmpleado, TipoHorario } from '../../../comun/enumeraciones/empleado.enum';
import { PaginacionDto } from '../../../comun/dto/paginacion.dto';
import { PATRON_HORA } from '../../sucursales/dto/sucursal.dto';

export class CrearEmpleadoDto {
  @ApiProperty({ example: 'Carlos Quispe Mamani' })
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  nombreCompleto: string;

  @ApiProperty({ example: '1234567 LP' })
  @IsString()
  @MaxLength(20)
  ci: string;

  @ApiProperty({ example: '71234567' })
  @Matches(/^[0-9+ ]{7,20}$/, { message: 'El teléfono no es válido' })
  telefono: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  direccion?: string;

  @ApiPropertyOptional({ example: '1995-04-12' })
  @IsOptional()
  @IsDateString()
  fechaNacimiento?: string;

  @ApiProperty()
  @IsUUID()
  sucursalId: string;

  @ApiProperty({ enum: CargoEmpleado })
  @IsEnum(CargoEmpleado)
  cargo: CargoEmpleado;

  @ApiProperty({ enum: TipoHorario })
  @IsEnum(TipoHorario)
  tipoHorario: TipoHorario;

  @ApiProperty({ example: 'barbero@royalbarber.bo' })
  @IsEmail()
  correo: string;

  @ApiProperty({ example: 'cquispe' })
  @Matches(/^[a-zA-Z0-9_.]{4,50}$/, { message: 'El nombre de usuario debe tener de 4 a 50 caracteres alfanuméricos' })
  nombreUsuario: string;

  @ApiProperty({ example: 'Clave1234' })
  @Matches(/^(?=.*[A-Za-z])(?=.*[0-9]).{8,64}$/, { message: 'La contraseña debe tener al menos 8 caracteres con letras y números' })
  contrasena: string;
}

export class ActualizarEmpleadoDto extends PartialType(OmitType(CrearEmpleadoDto, ['nombreUsuario', 'contrasena'] as const)) {}

export class CambiarEstadoEmpleadoDto {
  @ApiProperty({ enum: EstadoEmpleado })
  @IsEnum(EstadoEmpleado)
  estado: EstadoEmpleado;
}

export class TurnoDto {
  @ApiProperty({ minimum: 0, maximum: 6 })
  @IsInt()
  @Min(0)
  @Max(6)
  diaSemana: number;

  @ApiProperty({ example: '09:00' })
  @Matches(PATRON_HORA)
  horaInicio: string;

  @ApiProperty({ example: '18:00' })
  @Matches(PATRON_HORA)
  horaFin: string;
}

export class ActualizarTurnosDto {
  @ApiProperty({ type: [TurnoDto] })
  @IsArray()
  @ArrayMaxSize(14)
  @ValidateNested({ each: true })
  @Type(() => TurnoDto)
  turnos: TurnoDto[];
}

export class FiltroEmpleadosDto extends PaginacionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sucursalId?: string;

  @ApiPropertyOptional({ enum: CargoEmpleado })
  @IsOptional()
  @IsEnum(CargoEmpleado)
  cargo?: CargoEmpleado;

  @ApiPropertyOptional({ enum: EstadoEmpleado })
  @IsOptional()
  @IsEnum(EstadoEmpleado)
  estado?: EstadoEmpleado;
}
