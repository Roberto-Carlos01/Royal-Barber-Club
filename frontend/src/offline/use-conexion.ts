import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { suscribirPendientes, sincronizar } from './cola-sincronizacion';

export function useConexion() {
  const [enLinea, setEnLinea] = useState(navigator.onLine);
  const [pendientes, setPendientes] = useState(0);
  const cliente = useQueryClient();

  useEffect(() => {
    const ejecutarSincronizacion = async () => {
      const resultado = await sincronizar().catch(() => null);
      if (resultado) {
        const errores = resultado.procesadas - resultado.exitosas;
        if (resultado.exitosas > 0) {
          toast.success(`${resultado.exitosas} registros sin conexión sincronizados`);
          void cliente.invalidateQueries();
        }
        if (errores > 0) {
          toast.error(`${errores} registros no pudieron sincronizarse. Revíselos en la cola.`);
        }
      }
    };
    const alConectar = () => {
      setEnLinea(true);
      void ejecutarSincronizacion();
    };
    const alDesconectar = () => setEnLinea(false);
    window.addEventListener('online', alConectar);
    window.addEventListener('offline', alDesconectar);
    const cancelar = suscribirPendientes(setPendientes);
    const intervalo = window.setInterval(ejecutarSincronizacion, 60000);
    void ejecutarSincronizacion();
    return () => {
      window.removeEventListener('online', alConectar);
      window.removeEventListener('offline', alDesconectar);
      window.clearInterval(intervalo);
      cancelar();
    };
  }, [cliente]);

  return { enLinea, pendientes, sincronizarAhora: sincronizar };
}
