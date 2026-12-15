import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Notificacion } from './entidades/notificacion.entidad';
import { CanalNotificacion } from '../../comun/enumeraciones/notificacion.enum';
import { CorreoCanal } from './canales/correo.canal';
import { WhatsappCanal } from './canales/whatsapp.canal';
import { Usuario } from '../usuarios/entidades/usuario.entidad';
import { PaginacionDto, calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';

export interface SolicitudNotificacion {
  usuarioId: string;
  tipo: string;
  titulo: string;
  mensaje: string;
  enviarCorreo?: boolean;
  telefono?: string | null;
}

@Injectable()
export class NotificacionesServicio {
  constructor(
    @InjectRepository(Notificacion)
    private readonly repositorio: Repository<Notificacion>,
    @InjectRepository(Usuario)
    private readonly usuarios: Repository<Usuario>,
    private readonly correo: CorreoCanal,
    private readonly whatsapp: WhatsappCanal,
  ) {}

  async notificar(solicitud: SolicitudNotificacion) {
    const notificacion = await this.repositorio.save(
      this.repositorio.create({
        usuarioId: solicitud.usuarioId,
        canal: CanalNotificacion.SISTEMA,
        tipo: solicitud.tipo,
        titulo: solicitud.titulo,
        mensaje: solicitud.mensaje,
        enviadaEn: new Date(),
      }),
    );
    if (solicitud.enviarCorreo !== false) {
      const usuario = await this.usuarios.findOne({ where: { id: solicitud.usuarioId } });
      if (usuario) {
        await this.correo.enviar({ destino: usuario.correo, asunto: solicitud.titulo, contenido: solicitud.mensaje });
      }
    }
    if (solicitud.telefono) {
      await this.whatsapp.enviar({ destino: solicitud.telefono, asunto: solicitud.titulo, contenido: solicitud.mensaje });
    }
    return notificacion;
  }

  enviarCorreoDirecto(destino: string, asunto: string, contenido: string) {
    return this.correo.enviar({ destino, asunto, contenido });
  }

  async listarDeUsuario(usuarioId: string, filtro: PaginacionDto) {
    const [datos, total] = await this.repositorio.findAndCount({
      where: { usuarioId },
      order: { creadoEn: 'DESC' },
      skip: calcularSalto(filtro),
      take: filtro.limite,
    });
    const noLeidas = await this.repositorio.count({ where: { usuarioId, leidaEn: IsNull() } });
    return { ...paginar(datos, total, filtro.pagina, filtro.limite), noLeidas };
  }

  async marcarLeida(usuarioId: string, id: string) {
    const notificacion = await this.repositorio.findOne({ where: { id, usuarioId } });
    if (!notificacion) {
      throw new NotFoundException('Notificación no encontrada');
    }
    notificacion.leidaEn = new Date();
    return this.repositorio.save(notificacion);
  }

  async marcarTodasLeidas(usuarioId: string) {
    await this.repositorio.update({ usuarioId, leidaEn: IsNull() }, { leidaEn: new Date() });
    return { mensaje: 'Notificaciones marcadas como leídas' };
  }

  async notificarARoles(roles: string[], sucursalId: string | null, tipo: string, titulo: string, mensaje: string) {
    const consulta = this.usuarios
      .createQueryBuilder('usuario')
      .leftJoin('usuario.empleado', 'empleado')
      .where('usuario.rol IN (:...roles)', { roles })
      .andWhere('usuario.activo = true');
    if (sucursalId) {
      consulta.andWhere('(usuario.rol = :administrador OR empleado.sucursal_id = :sucursalId)', {
        administrador: 'ADMINISTRADOR',
        sucursalId,
      });
    }
    const destinatarios = await consulta.getMany();
    for (const destinatario of destinatarios) {
      await this.notificar({ usuarioId: destinatario.id, tipo, titulo, mensaje, enviarCorreo: false });
    }
  }
}
