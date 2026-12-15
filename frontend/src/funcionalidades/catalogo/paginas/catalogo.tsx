import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useListado, useMutacion, enviar } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import type { Combo, Servicio } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando } from '@/componentes/comunes/estados';
import { Campo } from '@/componentes/comunes/campo';
import { Confirmar } from '@/componentes/comunes/confirmar';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto, Casilla, Entrada, Selector } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia, InsigniaEstado } from '@/componentes/ui/insignia';
import { Pestanas, ListaPestanas, Pestana, ContenidoPestana } from '@/componentes/ui/pestanas';
import { cn, moneda } from '@/lib/utilidades';

interface DatosServicio {
  nombre: string;
  descripcion: string;
  categoria: string;
  precio: number;
  duracionMinutos: number;
  usaProductos: boolean;
  porcentajeComision: string;
  activo: boolean;
}

function FormularioServicio({ servicio, alCerrar }: { servicio: Servicio | null; alCerrar: () => void }) {
  const formulario = useForm<DatosServicio>({
    defaultValues: {
      nombre: servicio?.nombre ?? '',
      descripcion: servicio?.descripcion ?? '',
      categoria: servicio?.categoria ?? 'Cortes',
      precio: servicio?.precio ?? 30,
      duracionMinutos: servicio?.duracionMinutos ?? 30,
      usaProductos: servicio?.usaProductos ?? false,
      porcentajeComision: servicio?.porcentajeComision?.toString() ?? '',
      activo: servicio?.activo ?? true,
    },
  });
  const guardar = useMutacion(
    (datos: DatosServicio) => {
      const cuerpo = {
        ...datos,
        precio: Number(datos.precio),
        duracionMinutos: Number(datos.duracionMinutos),
        porcentajeComision: datos.porcentajeComision === '' ? undefined : Number(datos.porcentajeComision),
        descripcion: datos.descripcion || undefined,
      };
      return servicio ? enviar.patch(`/servicios/${servicio.id}`, cuerpo) : enviar.post('/servicios', cuerpo);
    },
    { exito: 'Servicio guardado', invalidar: [['servicios']], alTerminar: alCerrar },
  );
  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo={servicio ? 'Editar servicio' : 'Nuevo servicio'}
      pie={
        <Boton cargando={guardar.isPending} onClick={formulario.handleSubmit((datos) => guardar.mutate(datos))}>
          Guardar
        </Boton>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre" className="sm:col-span-2">
          <Entrada {...formulario.register('nombre', { required: true })} />
        </Campo>
        <Campo etiqueta="Categoría">
          <Entrada {...formulario.register('categoria')} />
        </Campo>
        <Campo etiqueta="Precio (Bs)">
          <Entrada type="number" step="0.5" min={0} {...formulario.register('precio', { required: true })} />
        </Campo>
        <Campo etiqueta="Duración (min)">
          <Entrada type="number" min={5} max={480} {...formulario.register('duracionMinutos', { required: true })} />
        </Campo>
        <Campo etiqueta="Comisión propia (%)" ayuda="Vacío = regla general">
          <Entrada type="number" min={0} max={100} {...formulario.register('porcentajeComision')} />
        </Campo>
        <Campo etiqueta="Descripción" className="sm:col-span-2">
          <AreaTexto {...formulario.register('descripcion')} />
        </Campo>
        <label className="flex items-center gap-2 text-sm">
          <Casilla {...formulario.register('usaProductos')} /> Usa productos de la barbería
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Casilla {...formulario.register('activo')} /> Disponible para reservas
        </label>
      </form>
    </Dialogo>
  );
}

interface DatosCombo {
  nombre: string;
  descripcion: string;
  porcentajeDescuento: number;
  estado: 'ACTIVO' | 'INACTIVO';
  fechaInicio: string;
  fechaFin: string;
}

function FormularioCombo({ combo, servicios, alCerrar }: { combo: Combo | null; servicios: Servicio[]; alCerrar: () => void }) {
  const [seleccion, setSeleccion] = useState<string[]>(combo?.servicios.map((servicio) => servicio.id) ?? []);
  const formulario = useForm<DatosCombo>({
    defaultValues: {
      nombre: combo?.nombre ?? '',
      descripcion: combo?.descripcion ?? '',
      porcentajeDescuento: combo?.porcentajeDescuento ?? 10,
      estado: combo?.estado ?? 'ACTIVO',
      fechaInicio: combo?.fechaInicio ?? '',
      fechaFin: combo?.fechaFin ?? '',
    },
  });
  const descuento = Number(formulario.watch('porcentajeDescuento') || 0);
  const original = servicios.filter((servicio) => seleccion.includes(servicio.id)).reduce((suma, servicio) => suma + servicio.precio, 0);
  const guardar = useMutacion(
    (datos: DatosCombo) => {
      const cuerpo = {
        ...datos,
        porcentajeDescuento: Number(datos.porcentajeDescuento),
        serviciosIds: seleccion,
        descripcion: datos.descripcion || undefined,
        fechaInicio: datos.fechaInicio || undefined,
        fechaFin: datos.fechaFin || undefined,
      };
      return combo ? enviar.patch(`/combos/${combo.id}`, cuerpo) : enviar.post('/combos', cuerpo);
    },
    { exito: 'Combo guardado', invalidar: [['combos']], alTerminar: alCerrar },
  );
  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo={combo ? 'Editar combo' : 'Nuevo combo'}
      ancho="lg"
      pie={
        <Boton disabled={seleccion.length < 2} cargando={guardar.isPending} onClick={formulario.handleSubmit((datos) => guardar.mutate(datos))}>
          Guardar
        </Boton>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre" className="sm:col-span-2">
          <Entrada {...formulario.register('nombre', { required: true })} />
        </Campo>
        <Campo etiqueta="Servicios incluidos (mínimo 2)" className="sm:col-span-2">
          <div className="flex flex-wrap gap-2">
            {servicios.map((servicio) => (
              <button
                key={servicio.id}
                type="button"
                onClick={() => setSeleccion(seleccion.includes(servicio.id) ? seleccion.filter((id) => id !== servicio.id) : [...seleccion, servicio.id])}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm font-semibold',
                  seleccion.includes(servicio.id) ? 'border-primario bg-primario text-primario-texto' : 'border-borde',
                )}
              >
                {servicio.nombre}
              </button>
            ))}
          </div>
        </Campo>
        <Campo etiqueta="Descuento (%)">
          <Entrada type="number" min={0} max={100} {...formulario.register('porcentajeDescuento', { required: true })} />
        </Campo>
        <Campo etiqueta="Estado">
          <Selector {...formulario.register('estado')}>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </Selector>
        </Campo>
        <Campo etiqueta="Vigente desde">
          <Entrada type="date" {...formulario.register('fechaInicio')} />
        </Campo>
        <Campo etiqueta="Vigente hasta">
          <Entrada type="date" {...formulario.register('fechaFin')} />
        </Campo>
        <Campo etiqueta="Descripción" className="sm:col-span-2">
          <AreaTexto {...formulario.register('descripcion')} />
        </Campo>
        <p className="rounded-lg bg-superficie-2 p-3 text-sm sm:col-span-2">
          Precio normal {moneda(original)} → <span className="font-bold text-primario">{moneda(original * (1 - descuento / 100))}</span>
        </p>
      </form>
    </Dialogo>
  );
}

export default function PaginaCatalogoAdmin() {
  const esAdmin = useSesion((estado) => estado.tieneRol('ADMINISTRADOR'));
  const { data: servicios, isLoading } = useListado<Servicio>(['servicios', 'admin'], '/servicios', { limite: 100 });
  const { data: combos } = useListado<Combo>(['combos', 'admin'], '/combos', { limite: 100 });
  const [servicioEditado, setServicioEditado] = useState<Servicio | null | undefined>(undefined);
  const [comboEditado, setComboEditado] = useState<Combo | null | undefined>(undefined);
  const eliminarServicio = useMutacion((id: string) => enviar.eliminar(`/servicios/${id}`), { exito: 'Servicio eliminado', invalidar: [['servicios']] });
  const eliminarCombo = useMutacion((id: string) => enviar.eliminar(`/combos/${id}`), { exito: 'Combo eliminado', invalidar: [['combos']] });

  return (
    <>
      <EncabezadoPagina titulo="Servicios y combos" descripcion="Precios, duración y promociones que se muestran en el portal." />
      <Pestanas defaultValue="servicios">
        <ListaPestanas>
          <Pestana value="servicios">Servicios</Pestana>
          <Pestana value="combos">Combos y promociones</Pestana>
        </ListaPestanas>
        <ContenidoPestana value="servicios">
          <Tarjeta>
            {esAdmin && (
              <div className="flex justify-end border-b border-borde p-4">
                <Boton onClick={() => setServicioEditado(null)}>
                  <Plus /> Nuevo servicio
                </Boton>
              </div>
            )}
            {isLoading ? (
              <Cargando />
            ) : (
              <Tabla>
                <thead>
                  <tr>
                    <Th>Servicio</Th>
                    <Th>Categoría</Th>
                    <Th>Precio</Th>
                    <Th>Duración</Th>
                    <Th>Comisión</Th>
                    <Th>Estado</Th>
                    {esAdmin && <Th />}
                  </tr>
                </thead>
                <tbody>
                  {servicios?.datos.map((servicio) => (
                    <Fila key={servicio.id}>
                      <Td>
                        <p className="font-semibold">{servicio.nombre}</p>
                        {servicio.usaProductos && <p className="text-xs text-texto-suave">Usa productos</p>}
                      </Td>
                      <Td>{servicio.categoria ?? '—'}</Td>
                      <Td className="font-semibold">{moneda(servicio.precio)}</Td>
                      <Td>{servicio.duracionMinutos} min</Td>
                      <Td>{servicio.porcentajeComision !== null ? `${servicio.porcentajeComision}%` : servicio.usaProductos ? 'Con productos' : 'General'}</Td>
                      <Td>{servicio.activo ? <Insignia tono="exito">Activo</Insignia> : <Insignia>Inactivo</Insignia>}</Td>
                      {esAdmin && (
                        <Td className="whitespace-nowrap">
                          <Boton variante="fantasma" tamano="icono" onClick={() => setServicioEditado(servicio)} aria-label="Editar">
                            <Pencil />
                          </Boton>
                          <Confirmar
                            titulo="Eliminar servicio"
                            mensaje={`¿Eliminar "${servicio.nombre}" del catálogo?`}
                            peligro
                            alConfirmar={() => eliminarServicio.mutateAsync(servicio.id)}
                            disparador={(abrir) => (
                              <Boton variante="fantasma" tamano="icono" onClick={abrir} aria-label="Eliminar">
                                <Trash2 />
                              </Boton>
                            )}
                          />
                        </Td>
                      )}
                    </Fila>
                  ))}
                </tbody>
              </Tabla>
            )}
          </Tarjeta>
        </ContenidoPestana>
        <ContenidoPestana value="combos">
          <Tarjeta>
            {esAdmin && (
              <div className="flex justify-end border-b border-borde p-4">
                <Boton onClick={() => setComboEditado(null)}>
                  <Plus /> Nuevo combo
                </Boton>
              </div>
            )}
            <Tabla>
              <thead>
                <tr>
                  <Th>Combo</Th>
                  <Th>Servicios</Th>
                  <Th>Descuento</Th>
                  <Th>Precio</Th>
                  <Th>Estado</Th>
                  {esAdmin && <Th />}
                </tr>
              </thead>
              <tbody>
                {combos?.datos.map((combo) => (
                  <Fila key={combo.id}>
                    <Td className="font-semibold">{combo.nombre}</Td>
                    <Td>{combo.servicios.map((servicio) => servicio.nombre).join(' + ')}</Td>
                    <Td>{combo.porcentajeDescuento}%</Td>
                    <Td>
                      <span className="text-xs text-texto-suave line-through">{moneda(combo.precioOriginal)}</span> <span className="font-semibold">{moneda(combo.precioFinal)}</span>
                    </Td>
                    <Td>
                      <InsigniaEstado estado={combo.vigente ? 'ACTIVO' : 'INACTIVO'} />
                    </Td>
                    {esAdmin && (
                      <Td className="whitespace-nowrap">
                        <Boton variante="fantasma" tamano="icono" onClick={() => setComboEditado(combo)} aria-label="Editar">
                          <Pencil />
                        </Boton>
                        <Confirmar
                          titulo="Eliminar combo"
                          mensaje={`¿Eliminar "${combo.nombre}"?`}
                          peligro
                          alConfirmar={() => eliminarCombo.mutateAsync(combo.id)}
                          disparador={(abrir) => (
                            <Boton variante="fantasma" tamano="icono" onClick={abrir} aria-label="Eliminar">
                              <Trash2 />
                            </Boton>
                          )}
                        />
                      </Td>
                    )}
                  </Fila>
                ))}
              </tbody>
            </Tabla>
          </Tarjeta>
        </ContenidoPestana>
      </Pestanas>
      {servicioEditado !== undefined && <FormularioServicio servicio={servicioEditado} alCerrar={() => setServicioEditado(undefined)} />}
      {comboEditado !== undefined && <FormularioCombo combo={comboEditado} servicios={servicios?.datos ?? []} alCerrar={() => setComboEditado(undefined)} />}
    </>
  );
}
