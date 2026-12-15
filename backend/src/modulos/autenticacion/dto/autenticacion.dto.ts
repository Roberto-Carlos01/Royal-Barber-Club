import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Equals, IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const PATRON_CONTRASENA = /^(?=.*[A-Za-z])(?=.*[0-9]).{8,64}$/;
const MENSAJE_CONTRASENA = 'La contraseña debe tener entre 8 y 64 caracteres, con letras y números';

export class RegistroDto {
  @ApiProperty({ example: 'cliente@correo.com' })
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(150)
  correo: string;

  @ApiProperty({ example: 'Clave1234' })
  @Matches(PATRON_CONTRASENA, { message: MENSAJE_CONTRASENA })
  contrasena: string;

  @ApiProperty({ example: 'Juan Pérez Mamani' })
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  nombreCompleto: string;

  @ApiProperty({ example: 'juanperez' })
  @Matches(/^[a-zA-Z0-9_.]{4,50}$/, { message: 'El nombre de usuario debe tener de 4 a 50 caracteres alfanuméricos' })
  nombreUsuario: string;

  @ApiPropertyOptional({ example: '71234567' })
  @IsOptional()
  @Matches(/^[0-9+ ]{7,20}$/, { message: 'El teléfono no es válido' })
  telefono?: string;

  @ApiProperty({ description: 'Consentimiento del tratamiento de datos personales' })
  @IsBoolean()
  @Equals(true, { message: 'Debe aceptar los términos y la política de datos' })
  aceptaTerminos: boolean;

  @ApiProperty({ description: 'Identificador del desafío CAPTCHA' })
  @IsString()
  @IsNotEmpty({ message: 'Debe completar el código CAPTCHA' })
  captchaId: string;

  @ApiProperty({ description: 'Texto ingresado del CAPTCHA' })
  @IsString()
  @IsNotEmpty({ message: 'Ingrese el código CAPTCHA' })
  captchaRespuesta: string;
}

export class IniciarSesionDto {
  @ApiProperty({ description: 'Correo o nombre de usuario' })
  @IsString()
  @IsNotEmpty()
  identificador: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  contrasena: string;

  @ApiProperty({ description: 'Identificador del desafío CAPTCHA' })
  @IsString()
  @IsNotEmpty({ message: 'Debe completar el código CAPTCHA' })
  captchaId: string;

  @ApiProperty({ description: 'Texto ingresado del CAPTCHA' })
  @IsString()
  @IsNotEmpty({ message: 'Ingrese el código CAPTCHA' })
  captchaRespuesta: string;
}

export class TokenDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token: string;
}

export class OlvideContrasenaDto {
  @ApiProperty()
  @IsEmail()
  correo: string;
}

export class RestablecerContrasenaDto extends TokenDto {
  @ApiProperty()
  @Matches(PATRON_CONTRASENA, { message: MENSAJE_CONTRASENA })
  nuevaContrasena: string;
}

export class CambiarContrasenaDto {
  @ApiProperty()
  @IsString()
  contrasenaActual: string;

  @ApiProperty()
  @Matches(PATRON_CONTRASENA, { message: MENSAJE_CONTRASENA })
  nuevaContrasena: string;
}

export class ReenviarVerificacionDto extends OlvideContrasenaDto {}
