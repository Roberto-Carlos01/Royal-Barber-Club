import { plainToInstance } from 'class-transformer';
import { IsIn, IsNotEmpty, IsNumberString, IsOptional, IsString, validateSync } from 'class-validator';

class VariablesEntorno {
  @IsOptional()
  @IsNumberString()
  PUERTO: string;

  @IsIn(['desarrollo', 'prueba', 'produccion'])
  ENTORNO: string;

  @IsNotEmpty()
  BD_HOST: string;

  @IsNotEmpty()
  BD_USUARIO: string;

  @IsNotEmpty()
  BD_NOMBRE: string;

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
