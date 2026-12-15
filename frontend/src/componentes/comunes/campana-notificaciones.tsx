import { Bell, CheckCheck } from 'lucide-react';
import * as Popover from '@radix-ui/react-popover';
import { useConsulta, useMutacion, enviar } from '@/api/consultas';
import type { Notificacion, Paginado } from '@/tipos/contratos';
import { haceTiempo, cn } from '@/lib/utilidades';
import { Boton } from '@/componentes/ui/boton';

type RespuestaNotificaciones = Paginado<Notificacion> & { noLeidas: number };

function textoPlano(html: string) {
  return new DOMParser().parseFromString(html, 'text/html').body.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

export function CampanaNotificaciones({ sobreOscuro = false }: { sobreOscuro?: boolean }) {
  const { data } = useConsulta<RespuestaNotificaciones>(['notificaciones'], '/mi/notificaciones', { limite: 15 });
  const marcarTodas = useMutacion(() => enviar.patch('/mi/notificaciones/leidas'), { invalidar: [['notificaciones']] });
  const marcar = useMutacion((id: string) => enviar.patch(`/mi/notificaciones/${id}/leida`), { invalidar: [['notificaciones']] });
  const noLeidas = data?.noLeidas ?? 0;

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          className={cn(
            'relative rounded-full p-2.5 transition',
            sobreOscuro ? 'text-bloque-texto/85 hover:bg-white/10 hover:text-bloque-texto' : 'text-texto-suave hover:bg-superficie-2 hover:text-texto',
          )}
          aria-label="Notificaciones"
        >
          <Bell className="size-5" />
          {noLeidas > 0 && (
            <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-acento text-xs font-bold text-white">
              {noLeidas > 9 ? '9+' : noLeidas}
            </span>
          )}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} className="z-50 w-[22rem] max-w-[calc(100vw-1rem)] rounded-xl border border-borde bg-superficie shadow-xl animar-aparicion">
          <div className="flex items-center justify-between border-b border-borde px-4 py-3">
            <p className="font-titulo">Notificaciones</p>
            {noLeidas > 0 && (
              <Boton variante="fantasma" tamano="sm" onClick={() => marcarTodas.mutate(undefined)}>
                <CheckCheck /> Marcar leídas
              </Boton>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {data?.datos.length ? (
              data.datos.map((notificacion) => (
                <button
                  key={notificacion.id}
                  onClick={() => !notificacion.leidaEn && marcar.mutate(notificacion.id)}
                  className={cn(
                    'block w-full border-b border-borde/60 px-4 py-3 text-left transition hover:bg-superficie-2',
                    !notificacion.leidaEn && 'bg-primario/5',
                  )}
                >
                  <div className="flex items-start gap-2">
                    {!notificacion.leidaEn && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primario" />}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{notificacion.titulo}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-texto-suave">{textoPlano(notificacion.mensaje)}</p>
                      <p className="mt-1 text-xs text-texto-suave/80">{haceTiempo(notificacion.creadoEn)}</p>
                    </div>
                  </div>
                </button>
              ))
            ) : (
              <p className="px-4 py-8 text-center text-sm text-texto-suave">No tienes notificaciones</p>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
