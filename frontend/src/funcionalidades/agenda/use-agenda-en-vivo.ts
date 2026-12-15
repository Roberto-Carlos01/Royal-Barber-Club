import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { socketAgenda } from '@/api/socket';

export function useAgendaEnVivo(sucursalId?: string) {
  const cliente = useQueryClient();
  useEffect(() => {
    const socket = socketAgenda();
    const unirse = () => socket.emit('unirse-sucursal', { sucursalId: sucursalId ?? 'todas' });
    const refrescar = () => {
      void cliente.invalidateQueries({ queryKey: ['agenda'] });
      void cliente.invalidateQueries({ queryKey: ['citas'] });
      void cliente.invalidateQueries({ queryKey: ['pagos'] });
    };
    unirse();
    socket.on('connect', unirse);
    socket.on('cita-creada', refrescar);
    socket.on('cita-actualizada', refrescar);
    socket.on('bloqueo-actualizado', refrescar);
    return () => {
      socket.off('connect', unirse);
      socket.off('cita-creada', refrescar);
      socket.off('cita-actualizada', refrescar);
      socket.off('bloqueo-actualizado', refrescar);
    };
  }, [sucursalId, cliente]);
}
