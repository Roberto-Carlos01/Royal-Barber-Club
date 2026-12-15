import { useState } from 'react';
import { useListado } from '@/api/consultas';
import type { RegistroAuditoria } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Insignia } from '@/componentes/ui/insignia';
import { Dialogo } from '@/componentes/ui/dialogo';
import { fechaHora } from '@/lib/utilidades';

const TONOS_ACCION = { POST: 'exito', PATCH: 'aviso', PUT: 'aviso', DELETE: 'peligro' } as const;
const TONOS_EVENTO = {
  INGRESO: 'exito',
  SALIDA: 'neutro',
  INGRESO_FALLIDO: 'peligro',
  ACCION: 'primario',
} as const;

const ETIQUETAS_EVENTO: Record<string, string> = {
  INGRESO: 'Ingreso',
  SALIDA: 'Salida',
  INGRESO_FALLIDO: 'Intento fallido',
};

function resumirNavegador(agente?: string | null): string {
  if (!agente) {
    return '—';
  }
  let browser = 'Otro';
  if (/Edg\//i.test(agente)) browser = 'Edge';
  else if (/OPR\//i.test(agente) || /Opera/i.test(agente)) browser = 'Opera';
  else if (/Chrome\//i.test(agente) && !/Chromium/i.test(agente)) browser = 'Chrome';
  else if (/Firefox\//i.test(agente)) browser = 'Firefox';
  else if (/Safari\//i.test(agente) && !/Chrome/i.test(agente)) browser = 'Safari';

  let os = '';
  if (/Windows/i.test(agente)) os = 'Windows';
  else if (/Android/i.test(agente)) os = 'Android';
  else if (/iPhone|iPad/i.test(agente)) os = 'iOS';
  else if (/Mac OS/i.test(agente)) os = 'macOS';
  else if (/Linux/i.test(agente)) os = 'Linux';

  return os ? `${browser} · ${os}` : browser;
}

export default function PaginaAuditoria() {
  const [filtros, setFiltros] = useState({ pagina: 1, entidad: '', tipoEvento: '', desde: '', hasta: '' });
  const [detalle, setDetalle] = useState<RegistroAuditoria | null>(null);
  const { data, isLoading } = useListado<RegistroAuditoria>(['auditoria'], '/auditoria', {
    ...filtros,
    desde: filtros.desde && filtros.hasta ? filtros.desde : undefined,
    hasta: filtros.desde && filtros.hasta ? filtros.hasta : undefined,
    limite: 25,
  });

  return (
    <>
      <EncabezadoPagina titulo="Auditoría y bitácora de acceso" descripcion="Registro de ingresos, salidas, navegador, IP y acciones del sistema." />
      <Tarjeta>
        <div className="grid gap-3 border-b border-borde p-4 sm:grid-cols-4">
          <Selector value={filtros.tipoEvento} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, tipoEvento: evento.target.value })}>
            <option value="">Todos los eventos</option>
            <option value="ACCESOS">Bitácora de acceso (Ingresos / Salidas)</option>
            <option value="INGRESO">Solo ingresos</option>
            <option value="SALIDA">Solo salidas</option>
            <option value="INGRESO_FALLIDO">Intentos fallidos</option>
            <option value="ACCION">Acciones de módulos</option>
          </Selector>
          <Entrada placeholder="Módulo (ej. Citas, Pagos)" value={filtros.entidad} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, entidad: evento.target.value })} />
          <Entrada type="date" value={filtros.desde} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, desde: evento.target.value })} />
          <Entrada type="date" value={filtros.hasta} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, hasta: evento.target.value })} />
        </div>
        {isLoading ? (
          <Cargando />
        ) : data?.datos.length === 0 ? (
          <div className="p-6">
            <EstadoVacio titulo="Sin registros en la bitácora" />
          </div>
        ) : (
          <Tabla>
            <thead>
              <tr>
                <Th>Fecha</Th>
                <Th>Usuario</Th>
                <Th>Evento</Th>
                <Th>Módulo / Ruta</Th>
                <Th>Navegador</Th>
                <Th>IP</Th>
                <Th>Estado</Th>
              </tr>
            </thead>
            <tbody>
              {data?.datos.map((registro) => {
                const tipo = registro.tipoEvento ?? 'ACCION';
                const esAcceso = tipo !== 'ACCION';
                return (
                  <Fila key={registro.id} className="cursor-pointer" onClick={() => setDetalle(registro)}>
                    <Td className="whitespace-nowrap text-xs">{fechaHora(registro.fecha)}</Td>
                    <Td className="font-medium">{registro.usuarioNombre ?? 'Anónimo'}</Td>
                    <Td>
                      {esAcceso ? (
                        <Insignia tono={TONOS_EVENTO[tipo as keyof typeof TONOS_EVENTO] ?? 'neutro'}>
                          {ETIQUETAS_EVENTO[tipo] ?? tipo}
                        </Insignia>
                      ) : (
                        <Insignia tono={TONOS_ACCION[registro.accion as keyof typeof TONOS_ACCION] ?? 'neutro'}>{registro.accion}</Insignia>
                      )}
                    </Td>
                    <Td>
                      <p className="text-xs font-semibold">{registro.entidad}</p>
                      <p className="max-w-60 truncate font-mono text-xs text-texto-suave">{registro.ruta}</p>
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-texto-suave" title={registro.navegador ?? undefined}>
                      {resumirNavegador(registro.navegador)}
                    </Td>
                    <Td className="text-xs text-texto-suave">{registro.ip ?? '—'}</Td>
                    <Td className="font-mono text-xs">{registro.codigoEstado}</Td>
                  </Fila>
                );
              })}
            </tbody>
          </Tabla>
        )}
        <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </Tarjeta>

      <Dialogo
        abierto={Boolean(detalle)}
        alCambiar={(abierto) => !abierto && setDetalle(null)}
        titulo="Detalle de auditoría"
        descripcion={detalle ? fechaHora(detalle.fecha) : undefined}
        ancho="lg"
      >
        {detalle && (
          <div className="flex flex-col gap-4 text-sm">
            <dl className="grid gap-3 rounded-xl bg-superficie-2/70 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-texto-suave">Usuario</dt>
                <dd className="font-semibold">{detalle.usuarioNombre ?? 'Anónimo'}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-suave">Evento / Acción</dt>
                <dd className="font-semibold">{ETIQUETAS_EVENTO[detalle.tipoEvento ?? ''] ?? `${detalle.accion} (${detalle.entidad})`}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-suave">Dirección IP</dt>
                <dd className="font-mono text-xs">{detalle.ip ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-suave">Estado HTTP</dt>
                <dd className="font-mono text-xs">{detalle.codigoEstado}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-texto-suave">Ruta</dt>
                <dd className="break-all font-mono text-xs">{detalle.ruta}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-texto-suave">Navegador (User-Agent)</dt>
                <dd className="break-all text-xs text-texto-suave">{detalle.navegador ?? 'No registrado'}</dd>
              </div>
            </dl>
            {detalle.datos && (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-texto-suave">Cuerpo registrado</p>
                <pre className="max-h-60 overflow-auto rounded-xl border border-borde bg-superficie-2/60 p-3 font-mono text-xs">
                  {JSON.stringify(detalle.datos, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Dialogo>
    </>
  );
}
