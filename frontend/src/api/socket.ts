import { io, type Socket } from 'socket.io-client';

let conexion: Socket | null = null;

export function socketAgenda(): Socket {
  conexion ??= io('/agenda', { transports: ['websocket'], autoConnect: true });
  return conexion;
}
