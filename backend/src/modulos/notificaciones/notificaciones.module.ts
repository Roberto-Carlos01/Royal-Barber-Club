import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notificacion } from './entidades/notificacion.entidad';
import { Usuario } from '../usuarios/entidades/usuario.entidad';
import { Cita } from '../citas/entidades/cita.entidad';
import { NotificacionesServicio } from './notificaciones.servicio';
import { NotificacionesOyente } from './notificaciones.oyente';
import { CorreoCanal } from './canales/correo.canal';
import { WhatsappCanal } from './canales/whatsapp.canal';
import { NotificacionesControlador } from './notificaciones.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Notificacion, Usuario, Cita])],
  controllers: [NotificacionesControlador],
  providers: [NotificacionesServicio, NotificacionesOyente, CorreoCanal, WhatsappCanal],
  exports: [NotificacionesServicio, NotificacionesOyente],
})
export class NotificacionesModule {}
