import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { AuditoriaServicio } from './auditoria.servicio';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';

const METODOS_AUDITABLES = ['POST', 'PUT', 'PATCH', 'DELETE'];
const CAMPOS_SENSIBLES = ['contrasena', 'nuevaContrasena', 'token', 'contrasenaActual', 'captchaRespuesta'];
const RUTAS_ACCESO_DEDICADO = ['/autenticacion/iniciar-sesion', '/autenticacion/cerrar-sesion'];

@Injectable()
export class AuditoriaInterceptor implements NestInterceptor {
  constructor(private readonly auditoria: AuditoriaServicio) {}

  intercept(contexto: ExecutionContext, siguiente: CallHandler): Observable<unknown> {
    const peticion = contexto.switchToHttp().getRequest<Request & { user?: UsuarioSesion }>();
    if (!METODOS_AUDITABLES.includes(peticion.method)) {
      return siguiente.handle();
    }
    if (RUTAS_ACCESO_DEDICADO.some((ruta) => peticion.originalUrl.includes(ruta))) {
      return siguiente.handle();
    }
    return siguiente.handle().pipe(
      tap(() => {
        const respuesta = contexto.switchToHttp().getResponse<Response>();
        const usuario = peticion.user;
        const agente = peticion.headers['user-agent'];
        void this.auditoria.registrar({
          usuarioId: usuario?.id ?? null,
          usuarioNombre: usuario?.nombreUsuario ?? null,
          tipoEvento: 'ACCION',
          accion: peticion.method,
          entidad: contexto.getClass().name.replace('Controlador', ''),
          ruta: peticion.originalUrl.slice(0, 200),
          datos: this.limpiar(peticion.body),
          ip: peticion.ip ?? null,
          navegador: typeof agente === 'string' ? agente.slice(0, 200) : null,
          codigoEstado: respuesta.statusCode,
        });
      }),
    );
  }

  private limpiar(cuerpo: unknown): Record<string, unknown> | null {
    if (!cuerpo || typeof cuerpo !== 'object') {
      return null;
    }
    const copia: Record<string, unknown> = { ...(cuerpo as Record<string, unknown>) };
    for (const campo of CAMPOS_SENSIBLES) {
      if (campo in copia) {
        copia[campo] = '***';
      }
    }
    return copia;
  }
}
