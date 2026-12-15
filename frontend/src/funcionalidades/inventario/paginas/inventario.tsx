import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AlertTriangle, ArrowLeftRight, CalendarX, PackagePlus, Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import { useConsulta, useListado, useMutacion, useSucursalActiva, useSucursales, enviar } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import { http } from '@/api/cliente-http';
import type { LoteProducto, Marca, MovimientoInventario, Producto, StockProducto, TipoMovimientoInventario } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Campo } from '@/componentes/comunes/campo';
import { Confirmar } from '@/componentes/comunes/confirmar';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta, DescripcionTarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto, Casilla, Entrada, Selector } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia } from '@/componentes/ui/insignia';
import { Pestanas, ListaPestanas, Pestana, ContenidoPestana } from '@/componentes/ui/pestanas';
import { cn, fecha, fechaHora, moneda } from '@/lib/utilidades';

interface DatosMovimiento {
  productoId: string;
  sucursalId: string;
  tipo: TipoMovimientoInventario;
  cantidad: number;
  motivo: string;
  fechaVencimiento: string;
  sucursalDestinoId: string;
}

function DialogoMovimiento({ productoInicial, alCerrar }: { productoInicial?: string; alCerrar: () => void }) {
  const sucursalActiva = useSucursalActiva();
  const { data: sucursales } = useSucursales();
  const { data: productos } = useListado<Producto>(['productos', 'selector'], '/productos', { limite: 100 });
  const formulario = useForm<DatosMovimiento>({
    defaultValues: { productoId: productoInicial ?? '', sucursalId: sucursalActiva ?? '', tipo: 'ENTRADA', cantidad: 1, motivo: 'Compra a proveedor', fechaVencimiento: '', sucursalDestinoId: '' },
  });
  const tipo = formulario.watch('tipo');
  const registrar = useMutacion(
    (datos: DatosMovimiento) =>
      enviar.post('/inventario/movimientos', {
        ...datos,
        cantidad: Number(datos.cantidad),
        fechaVencimiento: datos.fechaVencimiento || undefined,
        sucursalDestinoId: datos.tipo === 'TRANSFERENCIA' ? datos.sucursalDestinoId : undefined,
      }),
    { exito: 'Movimiento registrado', invalidar: [['inventario']], alTerminar: alCerrar },
  );
  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo="Movimiento de inventario"
      pie={
        <Boton cargando={registrar.isPending} onClick={formulario.handleSubmit((datos) => registrar.mutate(datos))}>
          Registrar
        </Boton>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Producto" className="sm:col-span-2">
          <Selector {...formulario.register('productoId', { required: true })}>
            <option value="">Seleccione</option>
            {productos?.datos.map((producto) => (
              <option key={producto.id} value={producto.id}>
                {producto.nombre}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo etiqueta="Tipo">
          <Selector {...formulario.register('tipo')}>
            <option value="ENTRADA">Entrada</option>
            <option value="SALIDA">Salida</option>
            <option value="AJUSTE">Ajuste por conteo</option>
            <option value="TRANSFERENCIA">Transferencia</option>
          </Selector>
        </Campo>
        <Campo etiqueta="Sucursal">
          <Selector {...formulario.register('sucursalId', { required: true })}>
            <option value="">Seleccione</option>
            {sucursales?.map((sucursal) => (
              <option key={sucursal.id} value={sucursal.id}>
                {sucursal.nombre}
              </option>
            ))}
          </Selector>
        </Campo>
        {tipo === 'TRANSFERENCIA' && (
          <Campo etiqueta="Sucursal destino" className="sm:col-span-2">
            <Selector {...formulario.register('sucursalDestinoId', { required: true })}>
              <option value="">Seleccione</option>
              {sucursales?.map((sucursal) => (
                <option key={sucursal.id} value={sucursal.id}>
                  {sucursal.nombre}
                </option>
              ))}
            </Selector>
          </Campo>
        )}
        <Campo etiqueta={tipo === 'AJUSTE' ? 'Stock físico contado' : 'Cantidad'}>
          <Entrada type="number" min={0} {...formulario.register('cantidad', { required: true })} />
        </Campo>
        {(tipo === 'ENTRADA' || tipo === 'TRANSFERENCIA') && (
          <Campo etiqueta="Fecha de vencimiento">
            <Entrada type="date" {...formulario.register('fechaVencimiento')} />
          </Campo>
        )}
        <Campo etiqueta="Motivo" className="sm:col-span-2">
          <Entrada maxLength={200} {...formulario.register('motivo', { required: true })} />
        </Campo>
      </form>
    </Dialogo>
  );
}

interface DatosProducto {
  nombre: string;
  codigo: string;
  descripcion: string;
  precioVenta: number;
  costo: number;
  marcaId: string;
  controlaVencimiento: boolean;
  activo: boolean;
}

function DialogoProducto({ producto, alCerrar }: { producto: Producto | null; alCerrar: () => void }) {
  const { data: marcas } = useListado<Marca>(['marcas', 'selector'], '/marcas', { limite: 100 });
  const formulario = useForm<DatosProducto>({
    defaultValues: {
      nombre: producto?.nombre ?? '',
      codigo: producto?.codigo ?? '',
      descripcion: producto?.descripcion ?? '',
      precioVenta: producto?.precioVenta ?? 0,
      costo: producto?.costo ?? 0,
      marcaId: producto?.marcaId ?? '',
      controlaVencimiento: producto?.controlaVencimiento ?? false,
      activo: producto?.activo ?? true,
    },
  });
  const guardar = useMutacion(
    (datos: DatosProducto) => {
      const cuerpo = {
        ...datos,
        precioVenta: Number(datos.precioVenta),
        costo: Number(datos.costo),
        codigo: datos.codigo || undefined,
        descripcion: datos.descripcion || undefined,
        marcaId: datos.marcaId || undefined,
      };
      return producto ? enviar.patch(`/productos/${producto.id}`, cuerpo) : enviar.post('/productos', cuerpo);
    },
    { exito: 'Producto guardado', invalidar: [['productos'], ['inventario']], alTerminar: alCerrar },
  );
  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo={producto ? 'Editar producto' : 'Nuevo producto'}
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
        <Campo etiqueta="Código">
          <Entrada {...formulario.register('codigo')} />
        </Campo>
        <Campo etiqueta="Marca / proveedor">
          <Selector {...formulario.register('marcaId')}>
            <option value="">Sin marca</option>
            {marcas?.datos.map((marca) => (
              <option key={marca.id} value={marca.id}>
                {marca.nombre}
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo etiqueta="Precio de venta (Bs)">
          <Entrada type="number" step="0.5" min={0} {...formulario.register('precioVenta', { required: true })} />
        </Campo>
        <Campo etiqueta="Costo (Bs)">
          <Entrada type="number" step="0.5" min={0} {...formulario.register('costo', { required: true })} />
        </Campo>
        <Campo etiqueta="Descripción" className="sm:col-span-2">
          <AreaTexto {...formulario.register('descripcion')} />
        </Campo>
        <label className="flex items-center gap-2 text-sm">
          <Casilla {...formulario.register('controlaVencimiento')} /> Controla fecha de vencimiento
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Casilla {...formulario.register('activo')} /> Activo
        </label>
      </form>
    </Dialogo>
  );
}

function PestanaStock() {
  const sucursalId = useSucursalActiva();
  const [filtros, setFiltros] = useState({ pagina: 1, buscar: '', bajoStock: false });
  const [movimiento, setMovimiento] = useState<string | null>(null);
  const [productoEditado, setProductoEditado] = useState<Producto | null | undefined>(undefined);
  const { data, isLoading } = useListado<StockProducto>(['inventario', 'stock'], '/inventario/stock', {
    ...filtros,
    bajoStock: filtros.bajoStock || undefined,
    sucursalId,
    limite: 20,
  });
  return (
    <Tarjeta>
      <div className="flex flex-wrap items-center gap-3 border-b border-borde p-4">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-3 size-4 text-texto-suave" />
          <Entrada className="pl-9" placeholder="Buscar producto" value={filtros.buscar} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, buscar: evento.target.value })} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Casilla checked={filtros.bajoStock} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, bajoStock: evento.target.checked })} /> Solo stock bajo
        </label>
        <div className="ml-auto flex gap-2">
          <Boton variante="contorno" onClick={() => setProductoEditado(null)}>
            <Plus /> Producto
          </Boton>
          <Boton onClick={() => setMovimiento('')}>
            <PackagePlus /> Movimiento
          </Boton>
        </div>
      </div>
      {isLoading ? (
        <Cargando />
      ) : data?.datos.length === 0 ? (
        <div className="p-6">
          <EstadoVacio titulo="Sin productos" />
        </div>
      ) : (
        <Tabla>
          <thead>
            <tr>
              <Th>Producto</Th>
              <Th>Marca</Th>
              <Th>Precio / costo</Th>
              <Th>Existencias por sucursal</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {data?.datos.map((fila) => (
              <Fila key={fila.producto.id}>
                <Td>
                  <p className="font-semibold">{fila.producto.nombre}</p>
                  <p className="font-mono text-xs text-texto-suave">{fila.producto.codigo}</p>
                </Td>
                <Td>{fila.producto.marca ?? '—'}</Td>
                <Td>
                  {moneda(fila.producto.precioVenta)} <span className="text-xs text-texto-suave">/ {moneda(fila.producto.costo)}</span>
                </Td>
                <Td>
                  <div className="flex flex-wrap gap-2">
                    {fila.existencias.length === 0 && <span className="text-xs text-texto-suave">Sin stock registrado</span>}
                    {fila.existencias.map((existencia) => (
                      <Insignia key={existencia.sucursalId} tono={existencia.bajoStock ? 'peligro' : 'exito'}>
                        {existencia.bajoStock && <AlertTriangle className="size-3" />} {existencia.sucursal}: {existencia.cantidad} (mín. {existencia.stockMinimo})
                      </Insignia>
                    ))}
                  </div>
                </Td>
                <Td className="whitespace-nowrap">
                  <Boton variante="fantasma" tamano="icono" onClick={() => setMovimiento(fila.producto.id)} aria-label="Movimiento">
                    <ArrowLeftRight />
                  </Boton>
                  <Boton
                    variante="fantasma"
                    tamano="icono"
                    aria-label="Editar producto"
                    onClick={async () => setProductoEditado((await http.get<Producto>(`/productos/${fila.producto.id}`)).data)}
                  >
                    <Pencil />
                  </Boton>
                </Td>
              </Fila>
            ))}
          </tbody>
        </Tabla>
      )}
      <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      {movimiento !== null && <DialogoMovimiento productoInicial={movimiento || undefined} alCerrar={() => setMovimiento(null)} />}
      {productoEditado !== undefined && <DialogoProducto producto={productoEditado} alCerrar={() => setProductoEditado(undefined)} />}
    </Tarjeta>
  );
}

function PestanaMovimientos() {
  const sucursalId = useSucursalActiva();
  const [filtros, setFiltros] = useState({ pagina: 1, tipo: '', desde: '', hasta: '' });
  const { data, isLoading } = useListado<MovimientoInventario>(['inventario', 'movimientos'], '/inventario/movimientos', { ...filtros, sucursalId, limite: 20 });
  return (
    <Tarjeta>
      <div className="grid gap-3 border-b border-borde p-4 sm:grid-cols-3">
        <Selector value={filtros.tipo} onChange={(evento) => setFiltros({ ...filtros, pagina: 1, tipo: evento.target.value })}>
          <option value="">Todos los tipos</option>
          <option value="ENTRADA">Entradas</option>
          <option value="SALIDA">Salidas</option>
          <option value="AJUSTE">Ajustes</option>
          <option value="TRANSFERENCIA">Transferencias</option>
        </Selector>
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
              <Th>Producto</Th>
              <Th>Sucursal</Th>
              <Th>Tipo</Th>
              <Th>Cantidad</Th>
              <Th>Saldo</Th>
              <Th>Motivo</Th>
            </tr>
          </thead>
          <tbody>
            {data?.datos.map((movimiento) => (
              <Fila key={movimiento.id}>
                <Td className="whitespace-nowrap">{fechaHora(movimiento.creadoEn)}</Td>
                <Td>{movimiento.producto.nombre}</Td>
                <Td>{movimiento.sucursal.nombre}</Td>
                <Td>
                  <Insignia>{movimiento.tipo}</Insignia>
                </Td>
                <Td className={cn('font-semibold', movimiento.cantidad >= 0 ? 'text-exito' : 'text-peligro')}>
                  {movimiento.cantidad > 0 ? '+' : ''}
                  {movimiento.cantidad}
                </Td>
                <Td>{movimiento.saldoResultante}</Td>
                <Td className="text-texto-suave">{movimiento.motivo}</Td>
              </Fila>
            ))}
          </tbody>
        </Tabla>
      )}
      <Paginador meta={data?.meta} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
    </Tarjeta>
  );
}

function PestanaVencimientos() {
  const sucursalId = useSucursalActiva();
  const [dias, setDias] = useState(60);
  const { data, isLoading } = useConsulta<LoteProducto[]>(['inventario', 'vencimientos'], '/inventario/por-vencer', { dias, sucursalId });
  return (
    <Tarjeta>
      <div className="flex items-center gap-3 border-b border-borde p-4 text-sm">
        Mostrar lotes que vencen en los próximos
        <Entrada type="number" min={1} max={365} className="w-24" value={dias} onChange={(evento) => setDias(Number(evento.target.value) || 30)} /> días
      </div>
      {isLoading ? (
        <Cargando />
      ) : data?.length === 0 ? (
        <div className="p-6">
          <EstadoVacio titulo="No hay productos por vencer" />
        </div>
      ) : (
        <Tabla>
          <thead>
            <tr>
              <Th>Producto</Th>
              <Th>Sucursal</Th>
              <Th>Cantidad</Th>
              <Th>Vence</Th>
            </tr>
          </thead>
          <tbody>
            {data?.map((lote) => (
              <Fila key={lote.id}>
                <Td className="font-semibold">{lote.producto.nombre}</Td>
                <Td>{lote.sucursal.nombre}</Td>
                <Td>{lote.cantidad}</Td>
                <Td>
                  <Insignia tono={lote.vencido ? 'peligro' : 'aviso'}>
                    <CalendarX className="size-3" /> {fecha(lote.fechaVencimiento)} {lote.vencido && '· vencido'}
                  </Insignia>
                </Td>
              </Fila>
            ))}
          </tbody>
        </Tabla>
      )}
    </Tarjeta>
  );
}

interface DatosMarca {
  nombre: string;
  contacto: string;
  telefono: string;
  correo: string;
  descripcion: string;
}

function PestanaMarcas() {
  const esAdmin = useSesion((estado) => estado.tieneRol('ADMINISTRADOR'));
  const { data, isLoading } = useListado<Marca>(['marcas'], '/marcas', { limite: 50 });
  const [marcaElegida, setMarcaElegida] = useState<string | null>(null);
  const [editando, setEditando] = useState<Marca | null | undefined>(undefined);
  const [seminario, setSeminario] = useState({ titulo: '', fecha: '', descripcion: '' });
  const { data: detalle } = useConsulta<Marca>(['marcas', marcaElegida], `/marcas/${marcaElegida}`, undefined, Boolean(marcaElegida));
  const formulario = useForm<DatosMarca>();
  const invalidar = [['marcas']];
  const guardar = useMutacion(
    (datos: DatosMarca) => {
      const cuerpo = Object.fromEntries(Object.entries(datos).filter(([, valor]) => valor !== ''));
      return editando ? enviar.patch(`/marcas/${editando.id}`, cuerpo) : enviar.post('/marcas', cuerpo);
    },
    { exito: 'Marca guardada', invalidar, alTerminar: () => setEditando(undefined) },
  );
  const eliminar = useMutacion((id: string) => enviar.eliminar(`/marcas/${id}`), { exito: 'Marca eliminada', invalidar, alTerminar: () => setMarcaElegida(null) });
  const crearSeminario = useMutacion(
    () => enviar.post(`/marcas/${marcaElegida}/seminarios`, { titulo: seminario.titulo, fecha: seminario.fecha, ...(seminario.descripcion ? { descripcion: seminario.descripcion } : {}) }),
    { exito: 'Seminario registrado', invalidar, alTerminar: () => setSeminario({ titulo: '', fecha: '', descripcion: '' }) },
  );
  const eliminarSeminario = useMutacion((id: string) => enviar.eliminar(`/marcas/${marcaElegida}/seminarios/${id}`), { exito: 'Seminario eliminado', invalidar });

  const abrirFormulario = (marca: Marca | null) => {
    formulario.reset({
      nombre: marca?.nombre ?? '',
      contacto: marca?.contacto ?? '',
      telefono: marca?.telefono ?? '',
      correo: marca?.correo ?? '',
      descripcion: marca?.descripcion ?? '',
    });
    setEditando(marca);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <Tarjeta>
        <EncabezadoTarjeta className="flex-row items-center justify-between">
          <TituloTarjeta>Marcas</TituloTarjeta>
          <Boton tamano="sm" onClick={() => abrirFormulario(null)}>
            <Plus /> Nueva
          </Boton>
        </EncabezadoTarjeta>
        <ContenidoTarjeta className="flex flex-col gap-1">
          {isLoading && <Cargando />}
          {data?.datos.map((marca) => (
            <button
              key={marca.id}
              onClick={() => setMarcaElegida(marca.id)}
              className={cn(
                'flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm',
                marcaElegida === marca.id ? 'bg-primario/15 text-primario' : 'hover:bg-superficie-2',
              )}
            >
              <span className="flex items-center gap-2 font-semibold">
                <Tag className="size-4" /> {marca.nombre}
              </span>
              <span className="text-xs text-texto-suave">{marca.cantidadProductos ?? 0} prod.</span>
            </button>
          ))}
        </ContenidoTarjeta>
      </Tarjeta>
      {detalle ? (
        <Tarjeta>
          <EncabezadoTarjeta className="flex-row items-start justify-between">
            <div>
              <TituloTarjeta>{detalle.nombre}</TituloTarjeta>
              <DescripcionTarjeta>
                {[detalle.contacto, detalle.telefono, detalle.correo].filter(Boolean).join(' · ') || 'Sin datos de contacto'}
              </DescripcionTarjeta>
            </div>
            <div className="flex gap-1">
              <Boton variante="fantasma" tamano="icono" onClick={() => abrirFormulario(detalle)} aria-label="Editar marca">
                <Pencil />
              </Boton>
              {esAdmin && (
                <Confirmar
                  titulo="Eliminar marca"
                  mensaje="Los productos quedarán sin marca asignada."
                  peligro
                  alConfirmar={() => eliminar.mutateAsync(detalle.id)}
                  disparador={(abrir) => (
                    <Boton variante="fantasma" tamano="icono" onClick={abrir} aria-label="Eliminar marca">
                      <Trash2 />
                    </Boton>
                  )}
                />
              )}
            </div>
          </EncabezadoTarjeta>
          <ContenidoTarjeta className="flex flex-col gap-6">
            {detalle.descripcion && <p className="text-sm text-texto-suave">{detalle.descripcion}</p>}
            <div>
              <p className="mb-2 text-xs font-bold text-texto-suave">Productos asociados</p>
              <div className="flex flex-wrap gap-2">
                {detalle.productos?.length ? (
                  detalle.productos.map((producto) => <Insignia key={producto.id}>{producto.nombre}</Insignia>)
                ) : (
                  <span className="text-sm text-texto-suave">Sin productos</span>
                )}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold text-texto-suave">Seminarios</p>
              <ul className="flex flex-col gap-2">
                {detalle.seminarios?.map((item) => (
                  <li key={item.id} className="flex items-center justify-between rounded-lg bg-superficie-2 px-3 py-2 text-sm">
                    <span>
                      <b>{fecha(item.fecha)}</b> · {item.titulo}
                    </span>
                    <Boton variante="fantasma" tamano="icono" onClick={() => eliminarSeminario.mutate(item.id)} aria-label="Eliminar seminario">
                      <Trash2 />
                    </Boton>
                  </li>
                ))}
              </ul>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_10rem_auto]">
                <Entrada placeholder="Título del seminario" value={seminario.titulo} onChange={(evento) => setSeminario({ ...seminario, titulo: evento.target.value })} />
                <Entrada type="date" value={seminario.fecha} onChange={(evento) => setSeminario({ ...seminario, fecha: evento.target.value })} />
                <Boton disabled={!seminario.titulo || !seminario.fecha} cargando={crearSeminario.isPending} onClick={() => crearSeminario.mutate(undefined)}>
                  Agregar
                </Boton>
              </div>
            </div>
          </ContenidoTarjeta>
        </Tarjeta>
      ) : (
        <EstadoVacio titulo="Selecciona una marca" descripcion="Verás su contacto, seminarios y productos asociados." />
      )}
      {editando !== undefined && (
        <Dialogo
          abierto
          alCambiar={(abierto) => !abierto && setEditando(undefined)}
          titulo={editando ? 'Editar marca' : 'Nueva marca'}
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
            <Campo etiqueta="Contacto">
              <Entrada {...formulario.register('contacto')} />
            </Campo>
            <Campo etiqueta="Teléfono">
              <Entrada {...formulario.register('telefono')} />
            </Campo>
            <Campo etiqueta="Correo" className="sm:col-span-2">
              <Entrada type="email" {...formulario.register('correo')} />
            </Campo>
            <Campo etiqueta="Descripción" className="sm:col-span-2">
              <AreaTexto {...formulario.register('descripcion')} />
            </Campo>
          </form>
        </Dialogo>
      )}
    </div>
  );
}

export default function PaginaInventario() {
  return (
    <>
      <EncabezadoPagina titulo="Inventario" descripcion="Stock por sucursal, movimientos, vencimientos y marcas proveedoras." />
      <Pestanas defaultValue="stock">
        <ListaPestanas>
          <Pestana value="stock">Stock</Pestana>
          <Pestana value="movimientos">Movimientos</Pestana>
          <Pestana value="vencimientos">Vencimientos</Pestana>
          <Pestana value="marcas">Marcas</Pestana>
        </ListaPestanas>
        <ContenidoPestana value="stock">
          <PestanaStock />
        </ContenidoPestana>
        <ContenidoPestana value="movimientos">
          <PestanaMovimientos />
        </ContenidoPestana>
        <ContenidoPestana value="vencimientos">
          <PestanaVencimientos />
        </ContenidoPestana>
        <ContenidoPestana value="marcas">
          <PestanaMarcas />
        </ContenidoPestana>
      </Pestanas>
    </>
  );
}
