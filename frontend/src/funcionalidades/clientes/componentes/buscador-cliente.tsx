import { useEffect, useState } from 'react';
import { Search, UserCheck, X } from 'lucide-react';
import { useListado } from '@/api/consultas';
import type { Cliente } from '@/tipos/contratos';
import { Entrada } from '@/componentes/ui/entrada';
import { Avatar } from '@/componentes/comunes/avatar';

export function BuscadorCliente({ seleccionado, alSeleccionar }: { seleccionado: Cliente | null; alSeleccionar: (cliente: Cliente | null) => void }) {
  const [texto, setTexto] = useState('');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    const temporizador = window.setTimeout(() => setBusqueda(texto.trim()), 300);
    return () => window.clearTimeout(temporizador);
  }, [texto]);

  const { data, isFetching } = useListado<Cliente>(['clientes', 'buscador'], '/clientes', { buscar: busqueda, limite: 6 }, busqueda.length >= 2);

  if (seleccionado) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-primario/50 bg-primario/5 p-3">
        <div className="flex items-center gap-3">
          <Avatar nombre={seleccionado.nombreCompleto} foto={seleccionado.fotoUrl} />
          <div>
            <p className="flex items-center gap-1 text-sm font-semibold">
              <UserCheck className="size-4 text-primario" /> {seleccionado.nombreCompleto}
            </p>
            <p className="text-xs text-texto-suave">
              CI {seleccionado.ci ?? '—'} · {seleccionado.puntos} puntos
            </p>
          </div>
        </div>
        <button onClick={() => alSeleccionar(null)} className="rounded-md p-1 hover:bg-superficie-2" aria-label="Quitar cliente">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <Search className="absolute left-3 top-3 size-4 text-texto-suave" />
      <Entrada className="pl-9" placeholder="Buscar por nombre, usuario, CI o teléfono" value={texto} onChange={(evento) => setTexto(evento.target.value)} />
      {busqueda.length >= 2 && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-borde bg-superficie shadow-xl">
          {isFetching && <p className="px-4 py-3 text-sm text-texto-suave">Buscando…</p>}
          {!isFetching && data?.datos.length === 0 && <p className="px-4 py-3 text-sm text-texto-suave">Sin resultados</p>}
          {data?.datos.map((cliente) => (
            <button
              key={cliente.id}
              type="button"
              onClick={() => {
                alSeleccionar(cliente);
                setTexto('');
              }}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-superficie-2"
            >
              <Avatar nombre={cliente.nombreCompleto} foto={cliente.fotoUrl} className="size-8" />
              <div>
                <p className="text-sm font-semibold">{cliente.nombreCompleto}</p>
                <p className="text-xs text-texto-suave">
                  {cliente.usuario ? `@${cliente.usuario.nombreUsuario} · ` : ''}CI {cliente.ci ?? '—'} · {cliente.telefono ?? 'sin teléfono'}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
