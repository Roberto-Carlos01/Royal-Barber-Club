import { io, type Socket } from 'socket.io-client';
import { URL_BASE_API } from '@/lib/utilidades';

let conexion: Socket | null = null;

export function socketAgenda(): Socket {
  conexion ??= io(`${URL_BASE_API}/agenda`, { transports: ['websocket'], autoConnect: true });
  return conexion;
}
