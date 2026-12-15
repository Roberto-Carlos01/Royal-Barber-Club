import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

interface ErrorCampo {
  campo: string;
  mensaje: string;
}

@Catch()
export class ExcepcionesHttpFiltro implements ExceptionFilter {
  private readonly registro = new Logger(ExcepcionesHttpFiltro.name);

  catch(excepcion: unknown, host: ArgumentsHost) {
    const contexto = host.switchToHttp();
    const respuesta = contexto.getResponse<Response>();
    const peticion = contexto.getRequest<Request>();
    let codigoEstado = HttpStatus.INTERNAL_SERVER_ERROR;
    let mensaje = 'Error interno del servidor';
    let errores: ErrorCampo[] | undefined;
    let detalles: Record<string, unknown> | undefined;

    if (excepcion instanceof HttpException) {
      codigoEstado = excepcion.getStatus();
      const cuerpo = excepcion.getResponse() as string | { message?: string | string[]; detalles?: Record<string, unknown> };
      if (typeof cuerpo === 'string') {
        mensaje = cuerpo;
      } else {
        if (Array.isArray(cuerpo.message)) {
          mensaje = 'Datos de entrada inválidos';
          errores = cuerpo.message.map((texto) => ({ campo: texto.split(' ')[0], mensaje: texto }));
        } else if (cuerpo.message) {
          mensaje = cuerpo.message;
        }
        if (cuerpo.detalles) {
          detalles = cuerpo.detalles;
        }
      }
    } else if (excepcion instanceof QueryFailedError) {
      const codigo = (excepcion as QueryFailedError & { code?: string }).code;
      if (codigo === '23505') {
        codigoEstado = HttpStatus.CONFLICT;
        mensaje = 'Ya existe un registro con esos datos únicos';
      } else if (codigo === '23503') {
        codigoEstado = HttpStatus.CONFLICT;
        mensaje = 'El registro está relacionado con otros datos';
      } else {
        this.registro.error(excepcion.message);
      }
    } else if (excepcion instanceof Error) {
      this.registro.error(excepcion.message, excepcion.stack);
    }

    respuesta.status(codigoEstado).json({
      codigoEstado,
      mensaje,
      errores,
      detalles,
      ruta: peticion.url,
      fecha: new Date().toISOString(),
    });
  }
}
