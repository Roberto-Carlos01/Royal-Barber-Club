import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { OnEvent } from '@nestjs/event-emitter';
import { Server, Socket } from 'socket.io';
import { EVENTOS, EventoBloqueo, EventoCita } from '../../comun/eventos/eventos-dominio';

@WebSocketGateway({
  namespace: '/agenda',
  cors: {
    origin: (process.env.URL_FRONTEND ?? 'http://localhost:5173')
      .split(',')
      .map((origen) => origen.trim())
      .filter(Boolean),
    credentials: true,
  },
})
export class AgendaGateway {
  @WebSocketServer()
  servidor: Server;

  @SubscribeMessage('unirse-sucursal')
  unirse(@ConnectedSocket() cliente: Socket, @MessageBody() datos: { sucursalId: string }) {
    for (const sala of cliente.rooms) {
      if (sala.startsWith('sucursal:')) {
        void cliente.leave(sala);
      }
    }
    void cliente.join(`sucursal:${datos.sucursalId}`);
    return { unido: datos.sucursalId };
  }

  @OnEvent(EVENTOS.CITA_CREADA)
  citaCreada(evento: EventoCita) {
    this.emitir(evento.sucursalId, 'cita-creada', evento);
  }

  @OnEvent(EVENTOS.CITA_ACTUALIZADA)
  citaActualizada(evento: EventoCita) {
    this.emitir(evento.sucursalId, 'cita-actualizada', evento);
  }

  @OnEvent(EVENTOS.CITA_CONFIRMADA)
  citaConfirmada(evento: EventoCita) {
    this.emitir(evento.sucursalId, 'cita-actualizada', evento);
  }

  @OnEvent(EVENTOS.CITA_CANCELADA)
  citaCancelada(evento: EventoCita) {
    this.emitir(evento.sucursalId, 'cita-actualizada', evento);
  }

  @OnEvent(EVENTOS.BLOQUEO_ACTUALIZADO)
  bloqueoActualizado(evento: EventoBloqueo) {
    this.emitir(evento.sucursalId, 'bloqueo-actualizado', evento);
  }

  private emitir(sucursalId: string, nombre: string, datos: unknown) {
    this.servidor?.to(`sucursal:${sucursalId}`).emit(nombre, datos);
    this.servidor?.to('sucursal:todas').emit(nombre, datos);
  }
}
