import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { enrutador } from './rutas/enrutador';
import { usePreferencias } from './almacen/preferencias.almacen';

const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30000, retry: 1, refetchOnWindowFocus: false },
  },
});

export function Aplicacion() {
  const tema = usePreferencias((estado) => estado.tema);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'oscuro');
  }, [tema]);

  return (
    <QueryClientProvider client={clienteConsultas}>
      <RouterProvider router={enrutador} />
      <Toaster richColors position="top-right" theme={tema === 'oscuro' ? 'dark' : 'light'} closeButton />
    </QueryClientProvider>
  );
}
