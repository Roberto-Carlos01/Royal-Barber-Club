import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class CambiarEstadoUsuarioDto {
  @ApiProperty()
  @IsBoolean()
  activo: boolean;
}
