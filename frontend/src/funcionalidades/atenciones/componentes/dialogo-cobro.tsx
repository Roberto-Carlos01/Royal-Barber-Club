import { useState } from 'react';
import { Banknote, CheckCircle2, Minus, Plus, QrCode, Trash2 } from 'lucide-react';
import { useListado, useMutacion, enviar } from '@/api/consultas';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { Campo } from '@/componentes/comunes/campo';
import { cn, moneda } from '@/lib/utilidades';
import type { Atencion, MetodoPago, Producto, ResultadoCobro } from '@/tipos/contratos';

export function DialogoCobro({ atencion, abierto, alCambiar }: { atencion: Atencion; abierto: boolean; alCambiar: (abierto: boolean) => void }) {
  const [metodo, setMetodo] = useState<MetodoPago>('EFECTIVO');
  const [puntos, setPuntos] = useState(0);
  const [productos, setProductos] = useState<{ producto: Producto; cantidad: number }[]>([]);
  const [productoElegido, setProductoElegido] = useState('');
  const [resultado, setResultado] = useState<ResultadoCobro | null>(null);
  const { data: catalogo } = useListado<Producto>(['productos', 'venta'], '/productos', { limite: 100 }, abierto);

  const saldo = atencion.saldoPendiente ?? atencion.total;
  const totalProductos = productos.reduce((suma, item) => suma + item.producto.precioVenta * item.cantidad, 0);
  const puntosDisponibles = atencion.cliente?.puntos ?? 0;

  const cobrar = useMutacion(
    () =>
      enviar.post<ResultadoCobro>(`/atenciones/${atencion.id}/cobrar`, {
        metodo,
        ...(puntos > 0 ? { puntosCanje: puntos } : {}),
        ...(productos.length ? { productos: productos.map((item) => ({ productoId: item.producto.id, cantidad: item.cantidad })) } : {}),
      }),
    { exito: 'Cobro registrado', invalidar: [['atenciones'], ['cajas'], ['comisiones'], ['agenda']], alTerminar: setResultado },
  );

  const agregarProducto = () => {
    const producto = catalogo?.datos.find((registro) => registro.id === productoElegido);
    if (!producto) {
      return;
    }
    const existente = productos.find((item) => item.producto.id === producto.id);
    setProductos(
      existente
        ? productos.map((item) => (item.producto.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item))
        : [...productos, { producto, cantidad: 1 }],
    );
    setProductoElegido('');
  };

  const cambiarCantidad = (id: string, delta: number) =>
    setProductos(
      productos
        .map((item) => (item.producto.id === id ? { ...item, cantidad: item.cantidad + delta } : item))
        .filter((item) => item.cantidad > 0),
    );

  return (
    <Dialogo
      abierto={abierto}
      alCambiar={(valor) => {
        alCambiar(valor);
        if (!valor) {
          setResultado(null);
        }
      }}
      titulo={resultado ? 'Cobro completado' : 'Cobrar atención'}
      ancho="md"
      pie={
        resultado ? (
          <Boton onClick={() => alCambiar(false)}>Listo</Boton>
        ) : (
          <Boton cargando={cobrar.isPending} onClick={() => cobrar.mutate(undefined)}>
            Registrar cobro
          </Boton>
        )
      }
    >
      {resultado ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <CheckCircle2 className="size-14 text-exito" />
          <p className="font-cifra text-4xl">{moneda(resultado.totalConProductos)}</p>
          <dl className="grid w-full grid-cols-2 gap-2 text-left text-sm">
            <dt className="text-texto-suave">Servicios</dt>
            <dd className="text-right">{moneda(resultado.total)}</dd>
            <dt className="text-texto-suave">Adelanto aplicado</dt>
            <dd className="text-right">- {moneda(resultado.adelanto)}</dd>
            {resultado.descuentoPuntos > 0 && (
              <>
                <dt className="text-texto-suave">Canje de puntos</dt>
                <dd className="text-right">- {moneda(resultado.descuentoPuntos)}</dd>
              </>
            )}
            {resultado.venta && (
              <>
                <dt className="text-texto-suave">Productos</dt>
                <dd className="text-right">{moneda(resultado.venta.total)}</dd>
              </>
            )}
            <dt className="text-texto-suave">Comisión del barbero</dt>
            <dd className="text-right font-semibold text-primario">{moneda(resultado.comisionBarbero)}</dd>
            <dt className="text-texto-suave">Puntos ganados</dt>
            <dd className="text-right font-semibold text-exito">+{resultado.puntosGanados}</dd>
          </dl>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ['EFECTIVO', 'Efectivo', Banknote],
                ['QR', 'QR', QrCode],
              ] as const
            ).map(([valor, texto, Icono]) => (
              <button
                key={valor}
                onClick={() => setMetodo(valor)}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl border py-4 font-semibold transition',
                  metodo === valor ? 'border-primario bg-primario/10 text-primario' : 'border-borde',
                )}
              >
                <Icono className="size-5" /> {texto}
              </button>
            ))}
          </div>
          {atencion.cliente && puntosDisponibles > 0 && (
            <Campo etiqueta={`Canjear puntos (disponibles: ${puntosDisponibles})`}>
              <Entrada
                type="number"
                min={0}
                max={puntosDisponibles}
                value={puntos}
                onChange={(evento) => setPuntos(Math.min(puntosDisponibles, Math.max(0, Number(evento.target.value))))}
              />
            </Campo>
          )}
          <Campo etiqueta="Agregar productos vendidos">
            <div className="flex gap-2">
              <Selector value={productoElegido} onChange={(evento) => setProductoElegido(evento.target.value)}>
                <option value="">Seleccione un producto</option>
                {catalogo?.datos.map((producto) => (
                  <option key={producto.id} value={producto.id}>
                    {producto.nombre} · {moneda(producto.precioVenta)}
                  </option>
                ))}
              </Selector>
              <Boton variante="secundario" onClick={agregarProducto} disabled={!productoElegido}>
                <Plus />
              </Boton>
            </div>
          </Campo>
          {productos.map((item) => (
            <div key={item.producto.id} className="flex items-center justify-between gap-2 rounded-lg bg-superficie-2 px-3 py-2 text-sm">
              <span className="font-semibold">{item.producto.nombre}</span>
              <div className="flex items-center gap-2">
                <button onClick={() => cambiarCantidad(item.producto.id, -1)} aria-label="Quitar uno">
                  {item.cantidad === 1 ? <Trash2 className="size-4" /> : <Minus className="size-4" />}
                </button>
                <span className="w-6 text-center font-bold">{item.cantidad}</span>
                <button onClick={() => cambiarCantidad(item.producto.id, 1)} aria-label="Agregar uno">
                  <Plus className="size-4" />
                </button>
                <span className="w-20 text-right">{moneda(item.producto.precioVenta * item.cantidad)}</span>
              </div>
            </div>
          ))}
          <div className="rounded-xl border border-borde p-4 text-sm">
            <div className="flex justify-between">
              <span>Saldo de servicios</span>
              <span>{moneda(saldo)}</span>
            </div>
            {totalProductos > 0 && (
              <div className="flex justify-between">
                <span>Productos</span>
                <span>{moneda(totalProductos)}</span>
              </div>
            )}
            {puntos > 0 && <p className="mt-1 text-xs text-texto-suave">El descuento por puntos se calcula al registrar el cobro.</p>}
            <div className="mt-2 flex justify-between border-t border-borde pt-2 font-cifra text-xl">
              <span>A cobrar</span>
              <span>{moneda(saldo + totalProductos)}</span>
            </div>
          </div>
        </div>
      )}
    </Dialogo>
  );
}
