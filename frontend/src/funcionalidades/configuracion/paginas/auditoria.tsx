import { useState } from 'react';
import { useListado } from '@/api/consultas';
import type { RegistroAuditoria } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Entrada } from '@/componentes/ui/entrada';
import { Insignia } from '@/componentes/ui/insignia';
import { fechaHora } from '@/lib/utilidades';

const TONOS = { POST: 'exito', PATCH: 'aviso', PUT: 'aviso', DELETE: 'peligro' } as const;

export default function PaginaAuditoria() {
  const [filtros, setFiltros] = useState({ pagina: 1, entidad: '', desde: '', hasta: '' });
  const { data, isLoading } = useListado<RegistroAuditoria>(['auditoria'], '/auditoria', {
    ...filtros,
    desde: filtros.desde && filtros.hasta ? filtros.desde : undefined,
    hasta: filtros.desde && filtros.hasta ? filtros.hasta : undefined,
    limite: 25,
  });

  return (
    <>
      <EncabezadoPagina titulo="Auditoría" descripcion="Bitácora de acciones realizadas en el sistema (protección de datos personales)." />
      <Tarjeta>
        <div className="grid gap-3 border-b border-borde p-4 sm:grid-cols-3">
          <Entrada placeholder="Módulo (ej. Citas, Pagos)" value={filtros.entidad} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, entidad: evento.target.value })} />
          <Entrada type="date" value={filtros.desde} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, desde: evento.target.value })} />
          <Entrada type="date" value={filtros.hasta} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, hasta: evento.target.value })} />
        </div>
        {isLoading ? (
          <Cargando />
        ) : (
          <Tabla>
            <thead>
              <tr>
                <Th>Fecha</Th>
                <Th>Usuario</Th>
                <Th>Acción</Th>
                <Th>Módulo</Th>
                <Th>Ruta</Th>
                <Th>Resultado</Th>
                <Th>IP</Th>
              </tr>
            </thead>
            <tbody>
              {data?.datos.map((registro) => (
                <Fila key={registro.id}>
                  <Td className="whitespace-nowrap text-xs">{fechaHora(registro.fecha)}</Td>
                  <Td>{registro.usuarioNombre ?? 'Anónimo'}</Td>
                  <Td>
                    <Insignia tono={TONOS[registro.accion as keyof typeof TONOS] ?? 'neutro'}>{registro.accion}</Insignia>
                  </Td>
                  <Td>{registro.entidad}</Td>
                  <Td className="max-w-72 truncate font-mono text-xs" title={JSON.stringify(registro.datos)}>
                    {registro.ruta}
                  </Td>
                  <Td>{registro.codigoEstado}</Td>
                  <Td className="text-xs text-texto-suave">{registro.ip}</Td>
                </Fila>
              ))}
            </tbody>
          </Tabla>
        )}
        <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </Tarjeta>
    </>
  );
}
