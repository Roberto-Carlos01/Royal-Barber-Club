import { DataSourceOptions } from 'typeorm';
import { ENTIDADES } from '../base-datos/entidades';
import { EstrategiaNombresSnake } from '../base-datos/estrategia-nombres';

export function construirOpcionesBaseDatos(entorno: NodeJS.ProcessEnv): DataSourceOptions {
  const url = entorno.DATABASE_URL?.trim();
  const usaSsl =
    entorno.BD_SSL === 'true' ||
    (Boolean(url) &&
      entorno.BD_SSL !== 'false' &&
      (url!.includes('sslmode=require') || url!.includes('.neon.tech')));

  return {
    type: 'postgres',
    ...(url
      ? { url }
      : {
          host: entorno.BD_HOST ?? 'localhost',
          port: Number(entorno.BD_PUERTO ?? 5432),
          username: entorno.BD_USUARIO ?? 'barberia',
          password: entorno.BD_CONTRASENA ?? 'barberia',
          database: entorno.BD_NOMBRE ?? 'royal_barber',
        }),
    ...(usaSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    entities: ENTIDADES,
    migrations: [__dirname + '/../base-datos/migraciones/*{.ts,.js}'],
    namingStrategy: new EstrategiaNombresSnake(),
    synchronize: false,
    migrationsRun: entorno.ENTORNO === 'produccion',
    logging: entorno.BD_REGISTRO === 'true',
  };
}
