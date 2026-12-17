import { plainToInstance } from 'class-transformer';
import { IsIn, IsNotEmpty, IsNumberString, IsOptional, IsString, ValidateIf, validateSync } from 'class-validator';

class VariablesEntorno {
  @IsOptional()
  @IsNumberString()
  PORT?: string;

  @IsOptional()
  @IsNumberString()
  PUERTO?: string;

  @IsIn(['desarrollo', 'prueba', 'produccion'])
  ENTORNO: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  DATABASE_URL?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  BD_SSL?: string;

  @ValidateIf((entorno: VariablesEntorno) => !entorno.DATABASE_URL)
  @IsNotEmpty()
  BD_HOST?: string;

  @ValidateIf((entorno: VariablesEntorno) => !entorno.DATABASE_URL)
  @IsNotEmpty()
  BD_USUARIO?: string;

  @ValidateIf((entorno: VariablesEntorno) => !entorno.DATABASE_URL)
  @IsNotEmpty()
  BD_NOMBRE?: string;

  @IsString()
  @IsNotEmpty()
  JWT_SECRETO_ACCESO: string;

  @IsString()
  @IsNotEmpty()
  JWT_SECRETO_REFRESCO: string;
}

export function validarEntorno(configuracion: Record<string, unknown>) {
  const validado = plainToInstance(VariablesEntorno, configuracion, { enableImplicitConversion: false });
  const errores = validateSync(validado, { skipMissingProperties: false, whitelist: false });
  if (errores.length > 0) {
    throw new Error(`Configuración de entorno inválida: ${errores.map((e) => e.property).join(', ')}`);
  }
  return configuracion;
}
