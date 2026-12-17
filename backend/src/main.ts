import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { ExcepcionesHttpFiltro } from './comun/filtros/excepciones-http.filtro';

async function iniciar() {
  process.env.TZ = 'America/La_Paz';
  const aplicacion = await NestFactory.create<NestExpressApplication>(AppModule);
  aplicacion.setGlobalPrefix('api/v1');
  aplicacion.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  aplicacion.use(cookieParser());
  aplicacion.set('trust proxy', 1);
  const origenes = (process.env.URL_FRONTEND ?? 'http://localhost:5173')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);
  aplicacion.enableCors({
    origin: origenes,
    credentials: true,
  });
  aplicacion.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );
  aplicacion.useGlobalFilters(new ExcepcionesHttpFiltro());

  const documento = new DocumentBuilder()
    .setTitle('Royal Barber Club API')
    .setDescription('Sistema de Gestión Integral de la barbería Royal Barber Club')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', aplicacion, SwaggerModule.createDocument(aplicacion, documento));

  const puerto = Number(process.env.PORT ?? process.env.PUERTO ?? 3000);
  await aplicacion.listen(puerto, '0.0.0.0');
  Logger.log(`API disponible en http://localhost:${puerto}/api/v1 · Documentación en /api/docs`, 'Arranque');
}

void iniciar();
