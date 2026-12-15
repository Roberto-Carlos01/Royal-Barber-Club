import { useState } from 'react';
import { toast } from 'sonner';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useListado, useMutacion, useSucursalActiva, enviar } from '@/api/consultas';
import type { Cliente, MetodoPago, Producto, Venta } from '@/tipos/contratos';
import { encolar } from '@/offline/cola-sincronizacion';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { Campo } from '@/componentes/comunes/campo';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia } from '@/componentes/ui/insignia';
import { BuscadorCliente } from '@/funcionalidades/clientes/componentes/buscador-cliente';
import { fechaHora, moneda } from '@/lib/utilidades';

function DialogoVenta({ sucursalId, alCerrar }: { sucursalId: string; alCerrar: () => void }) {
  const { data: productos } = useListado<Producto>(['productos', 'venta'], '/productos', { limite: 100 });
  const [carrito, setCarrito] = useState<{ producto: Producto; cantidad: number }[]>([]);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [metodo, setMetodo] = useState<MetodoPago>('EFECTIVO');
  const [busqueda, setBusqueda] = useState('');
  const total = carrito.reduce((suma, item) => suma + item.producto.precioVenta * item.cantidad, 0);
  const cuerpo = () => ({
    sucursalId,
    ...(cliente ? { clienteId: cliente.id } : {}),
    metodo,
    productos: carrito.map((item) => ({ productoId: item.producto.id, cantidad: item.cantidad })),
  });
  const vender = useMutacion(() => enviar.post('/ventas', { ...cuerpo(), idLocal: crypto.randomUUID() }), {
    exito: 'Venta registrada',
    invalidar: [['ventas'], ['cajas'], ['inventario']],
    alTerminar: alCerrar,
  });
  const cambiar = (producto: Producto, delta: number) => {
    const existente = carrito.find((item) => item.producto.id === producto.id);
    const nuevo = existente
      ? carrito.map((item) => (item.producto.id === producto.id ? { ...item, cantidad: item.cantidad + delta } : item))
      : [...carrito, { producto, cantidad: 1 }];
    setCarrito(nuevo.filter((item) => item.cantidad > 0));
  };
  const registrar = async () => {
    if (!navigator.onLine) {
      await encolar('VENTA', cuerpo(), `Venta de ${carrito.length} productos por ${moneda(total)}`);
      toast.success('Venta guardada sin conexión');
      alCerrar();
      return;
    }
    vender.mutate(undefined);
  };
  const visibles = productos?.datos.filter((producto) => producto.activo && producto.nombre.toLowerCase().includes(busqueda.toLowerCase())) ?? [];

  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo="Nueva venta de productos"
      ancho="lg"
      pie={
        <Boton disabled={carrito.length === 0} cargando={vender.isPending} onClick={registrar}>
          Cobrar {moneda(total)}
        </Boton>
      }
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <Entrada placeholder="Buscar producto" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} />
          <div className="flex max-h-80 flex-col gap-1 overflow-y-auto">
            {visibles.map((producto) => (
              <button
                key={producto.id}
                onClick={() => cambiar(producto, 1)}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-superficie-2"
              >
                <span>{producto.nombre}</span>
                <span className="font-semibold">{moneda(producto.precioVenta)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <Campo etiqueta="Cliente (opcional)">
            <BuscadorCliente seleccionado={cliente} alSeleccionar={setCliente} />
          </Campo>
          <div className="flex flex-col gap-2">
            {carrito.length === 0 && <p className="text-sm text-texto-suave">Toca un producto para agregarlo.</p>}
            {carrito.map((item) => (
              <div key={item.producto.id} className="flex items-center justify-between gap-2 rounded-lg bg-superficie-2 px-3 py-2 text-sm">
                <span className="truncate">{item.producto.nombre}</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => cambiar(item.producto, -1)} aria-label="Quitar uno">
                    {item.cantidad === 1 ? <Trash2 className="size-4" /> : <Minus className="size-4" />}
                  </button>
                  <span className="w-5 text-center font-bold">{item.cantidad}</span>
                  <button onClick={() => cambiar(item.producto, 1)} aria-label="Agregar uno">
                    <Plus className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <Campo etiqueta="Método de pago">
            <Selector value={metodo} onChange={(evento) => setMetodo(evento.target.value as MetodoPago)}>
              <option value="EFECTIVO">Efectivo</option>
              <option value="QR">QR</option>
            </Selector>
          </Campo>
        </div>
      </div>
    </Dialogo>
  );
}

export default function PaginaVentas() {
  const sucursalId = useSucursalActiva();
  const [pagina, setPagina] = useState(1);
  const [nueva, setNueva] = useState(false);
  const { data, isLoading } = useListado<Venta>(['ventas'], '/ventas', { sucursalId, pagina, limite: 15 });

  return (
    <>
      <EncabezadoPagina
        titulo="Ventas de productos"
        acciones={
          <Boton disabled={!sucursalId} onClick={() => setNueva(true)}>
            <ShoppingBag /> Nueva venta
          </Boton>
        }
      />
      <Tarjeta>
        {isLoading ? (
          <Cargando />
        ) : data?.datos.length === 0 ? (
          <div className="p-6">
            <EstadoVacio titulo="Sin ventas registradas" />
          </div>
        ) : (
          <Tabla>
            <thead>
              <tr>
                <Th>Fecha</Th>
                <Th>Productos</Th>
                <Th>Cliente</Th>
                <Th>Vendedor</Th>
                <Th>Método</Th>
                <Th>Total</Th>
              </tr>
            </thead>
            <tbody>
              {data?.datos.map((venta) => (
                <Fila key={venta.id}>
                  <Td className="whitespace-nowrap">{fechaHora(venta.creadoEn)}</Td>
                  <Td>{venta.detalles.map((detalle) => `${detalle.cantidad}× ${detalle.producto.nombre}`).join(', ')}</Td>
                  <Td>{venta.cliente?.nombreCompleto ?? '—'}</Td>
                  <Td>{venta.vendedor?.nombreCompleto ?? '—'}</Td>
                  <Td>
                    <Insignia>{venta.metodo}</Insignia>
                  </Td>
                  <Td className="font-semibold">{moneda(venta.total)}</Td>
                </Fila>
              ))}
            </tbody>
          </Tabla>
        )}
        <Paginador meta={data?.meta} alCambiar={setPagina} />
      </Tarjeta>
      {nueva && sucursalId && <DialogoVenta sucursalId={sucursalId} alCerrar={() => setNueva(false)} />}
    </>
  );
}
