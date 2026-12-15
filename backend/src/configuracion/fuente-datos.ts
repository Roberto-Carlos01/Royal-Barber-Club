import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { construirOpcionesBaseDatos } from './opciones-base-datos';

config();

export default new DataSource(construirOpcionesBaseDatos(process.env));
