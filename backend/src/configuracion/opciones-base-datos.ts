import { DataSourceOptions } from 'typeorm';
import { ENTIDADES } from '../base-datos/entidades';
import { EstrategiaNombresSnake } from '../base-datos/estrategia-nombres';

export function construirOpcionesBaseDatos(entorno: NodeJS.ProcessEnv): DataSourceOptions {
  return {
    type: 'postgres',
    host: entorno.BD_HOST ?? 'localhost',
    port: Number(entorno.BD_PUERTO ?? 5432),
    username: entorno.BD_USUARIO ?? 'barberia',
    password: entorno.BD_CONTRASENA ?? 'barberia',
    database: entorno.BD_NOMBRE ?? 'royal_barber',
    entities: ENTIDADES,
    migrations: [__dirname + '/../base-datos/migraciones/*{.ts,.js}'],
    namingStrategy: new EstrategiaNombresSnake(),
    synchronize: false,
    migrationsRun: entorno.ENTORNO === 'produccion',
    logging: entorno.BD_REGISTRO === 'true',
  };
}
