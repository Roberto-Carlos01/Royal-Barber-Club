import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowDownCircle, ArrowUpCircle, Banknote, Lock, QrCode, Unlock, Wallet } from 'lucide-react';
import { useConsulta, useListado, useMutacion, useSucursalActiva, enviar } from '@/api/consultas';
import type { Caja, MetodoPago, TipoMovimientoCaja } from '@/tipos/contratos';
import { encolar } from '@/offline/cola-sincronizacion';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { TarjetaMetrica } from '@/componentes/comunes/tarjeta-metrica';
import { Paginador } from '@/componentes/comunes/paginador';
import { Campo } from '@/componentes/comunes/campo';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta } from '@/componentes/ui/tarjeta';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Boton } from '@/componentes/ui/boton';
import { AreaTexto, Entrada, Selector } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia, InsigniaEstado } from '@/componentes/ui/insignia';
import { cn, fechaHora, hora, moneda } from '@/lib/utilidades';

function DialogoMovimiento({ caja, alCerrar }: { caja: Caja; alCerrar: () => void }) {
  const [tipo, setTipo] = useState<TipoMovimientoCaja>('EGRESO');
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [metodo, setMetodo] = useState<MetodoPago>('EFECTIVO');
  const cuerpo = () => ({ tipo, concepto, monto: Number(monto), metodo });
  const registrar = useMutacion(() => enviar.post(`/cajas/${caja.id}/movimientos`, { ...cuerpo(), idLocal: crypto.randomUUID() }), {
    exito: 'Movimiento registrado',
    invalidar: [['cajas']],
    alTerminar: alCerrar,
  });
  const guardar = async () => {
    if (!navigator.onLine) {
      await encolar('MOVIMIENTO_CAJA', { ...cuerpo(), sucursalId: caja.sucursalId }, `${tipo === 'INGRESO' ? 'Ingreso' : 'Egreso'}: ${concepto}`);
      toast.success('Movimiento guardado sin conexión');
      alCerrar();
      return;
    }
    registrar.mutate(undefined);
  };
  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo="Movimiento de caja"
      ancho="sm"
      pie={
        <Boton disabled={!concepto || Number(monto) <= 0} cargando={registrar.isPending} onClick={guardar}>
          Registrar
        </Boton>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2">
          {(['INGRESO', 'EGRESO'] as const).map((valor) => (
            <button
              key={valor}
              onClick={() => setTipo(valor)}
              className={cn(
                'rounded-xl border py-3 text-sm font-semibold',
                tipo === valor ? (valor === 'INGRESO' ? 'border-exito bg-exito/10 text-exito' : 'border-peligro bg-peligro/10 text-peligro') : 'border-borde',
              )}
            >
              {valor === 'INGRESO' ? 'Ingreso' : 'Egreso'}
            </button>
          ))}
        </div>
        <Campo etiqueta="Concepto">
          <Entrada value={concepto} maxLength={200} onChange={(evento) => setConcepto(evento.target.value)} placeholder="Ej. compra de insumos" />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="Monto (Bs)">
            <Entrada type="number" min={0} step="0.5" value={monto} onChange={(evento) => setMonto(evento.target.value)} />
          </Campo>
          <Campo etiqueta="Método">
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

function DialogoCierre({ caja, alCerrar }: { caja: Caja; alCerrar: () => void }) {
  const [contado, setContado] = useState(String(caja.resumen?.montoEsperadoEfectivo ?? 0));
  const [observaciones, setObservaciones] = useState('');
  const diferencia = Number(contado) - (caja.resumen?.montoEsperadoEfectivo ?? 0);
  const cerrar = useMutacion(
    () => enviar.post(`/cajas/${caja.id}/cerrar`, { montoContado: Number(contado), ...(observaciones ? { observaciones } : {}) }),
    { exito: 'Caja cerrada', invalidar: [['cajas']], alTerminar: alCerrar },
  );
  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo="Cierre de caja"
      ancho="sm"
      pie={
        <Boton variante="peligro" cargando={cerrar.isPending} onClick={() => cerrar.mutate(undefined)}>
          <Lock /> Cerrar caja
        </Boton>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-xl bg-superficie-2 p-4 text-sm">
          <div className="flex justify-between">
            <span>Efectivo esperado</span>
            <span className="font-bold">{moneda(caja.resumen?.montoEsperadoEfectivo)}</span>
          </div>
          <div className="flex justify-between text-texto-suave">
            <span>Cobros por QR (no se cuentan en caja)</span>
            <span>{moneda(caja.resumen?.ingresosQr)}</span>
          </div>
        </div>
        <Campo etiqueta="Efectivo contado (Bs)">
          <Entrada type="number" min={0} step="0.5" value={contado} onChange={(evento) => setContado(evento.target.value)} />
        </Campo>
        <p className={cn('text-sm font-semibold', diferencia === 0 ? 'text-exito' : 'text-peligro')}>
          Diferencia: {moneda(diferencia)} {diferencia > 0 ? '(sobrante)' : diferencia < 0 ? '(faltante)' : ''}
        </p>
        <AreaTexto placeholder="Observaciones" value={observaciones} onChange={(evento) => setObservaciones(evento.target.value)} />
      </div>
    </Dialogo>
  );
}

export default function PaginaCaja() {
  const sucursalId = useSucursalActiva();
  const [montoInicial, setMontoInicial] = useState('100');
  const [dialogo, setDialogo] = useState<'movimiento' | 'cierre' | null>(null);
  const [pagina, setPagina] = useState(1);
  const { data: caja, isLoading } = useConsulta<Caja | null>(['cajas', 'actual'], '/cajas/actual', { sucursalId }, Boolean(sucursalId));
  const { data: historial } = useListado<Caja>(['cajas', 'historial'], '/cajas', { sucursalId, pagina, limite: 10 });
  const abrir = useMutacion(() => enviar.post('/cajas/abrir', { sucursalId, montoInicial: Number(montoInicial) }), {
    exito: 'Caja abierta',
    invalidar: [['cajas']],
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Caja"
        descripcion="Apertura, movimientos y cierre diario por sucursal."
        acciones={
          caja && (
            <>
              <Boton variante="contorno" onClick={() => setDialogo('movimiento')}>
                <Wallet /> Movimiento
              </Boton>
              <Boton variante="peligro" onClick={() => setDialogo('cierre')}>
                <Lock /> Cerrar caja
              </Boton>
            </>
          )
        }
      />
      {!sucursalId ? (
        <EstadoVacio titulo="Selecciona una sucursal" descripcion="La caja se gestiona por sucursal." />
      ) : isLoading ? (
        <Cargando />
      ) : !caja ? (
        <Tarjeta className="mx-auto max-w-md p-6 text-center">
          <Unlock className="mx-auto size-10 text-primario" />
          <p className="mt-3 font-titulo text-base">La caja está cerrada</p>
          <p className="mt-1 text-sm text-texto-suave">Ábrela con el efectivo inicial para empezar a registrar cobros.</p>
          <div className="mt-5 flex gap-2">
            <Entrada type="number" min={0} value={montoInicial} onChange={(evento) => setMontoInicial(evento.target.value)} aria-label="Monto inicial" />
            <Boton cargando={abrir.isPending} onClick={() => abrir.mutate(undefined)}>
              Abrir caja
            </Boton>
          </div>
        </Tarjeta>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <TarjetaMetrica titulo="Efectivo en caja" valor={moneda(caja.resumen?.montoEsperadoEfectivo)} icono={Banknote} detalle={`Inicial ${moneda(caja.montoInicial)}`} />
            <TarjetaMetrica titulo="Cobros QR" valor={moneda(caja.resumen?.ingresosQr)} icono={QrCode} tono="exito" />
            <TarjetaMetrica titulo="Ingresos totales" valor={moneda(caja.resumen?.totalIngresos)} icono={ArrowUpCircle} tono="exito" />
            <TarjetaMetrica titulo="Egresos" valor={moneda(caja.resumen?.totalEgresos)} icono={ArrowDownCircle} tono="peligro" />
          </div>
          <Tarjeta>
            <EncabezadoTarjeta>
              <TituloTarjeta>Movimientos · abierta {fechaHora(caja.apertura)}</TituloTarjeta>
            </EncabezadoTarjeta>
            <ContenidoTarjeta className="p-0">
              {caja.movimientos?.length ? (
                <Tabla>
                  <thead>
                    <tr>
                      <Th>Hora</Th>
                      <Th>Concepto</Th>
                      <Th>Método</Th>
                      <Th className="text-right">Monto</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {caja.movimientos.map((movimiento) => (
                      <Fila key={movimiento.id}>
                        <Td>{hora(movimiento.creadoEn)}</Td>
                        <Td>{movimiento.concepto}</Td>
                        <Td>
                          <Insignia>{movimiento.metodo}</Insignia>
                        </Td>
                        <Td className={cn('text-right font-semibold', movimiento.tipo === 'INGRESO' ? 'text-exito' : 'text-peligro')}>
                          {movimiento.tipo === 'INGRESO' ? '+' : '-'} {moneda(movimiento.monto)}
                        </Td>
                      </Fila>
                    ))}
                  </tbody>
                </Tabla>
              ) : (
                <div className="p-6">
                  <EstadoVacio titulo="Sin movimientos todavía" />
                </div>
              )}
            </ContenidoTarjeta>
          </Tarjeta>
        </div>
      )}
      <Tarjeta className="mt-8">
        <EncabezadoTarjeta>
          <TituloTarjeta>Historial de cierres</TituloTarjeta>
        </EncabezadoTarjeta>
        <Tabla>
          <thead>
            <tr>
              <Th>Sucursal</Th>
              <Th>Apertura</Th>
              <Th>Cierre</Th>
              <Th>Esperado</Th>
              <Th>Contado</Th>
              <Th>Diferencia</Th>
              <Th>Estado</Th>
            </tr>
          </thead>
          <tbody>
            {historial?.datos.map((registro) => (
              <Fila key={registro.id}>
                <Td>{registro.sucursal?.nombre}</Td>
                <Td className="whitespace-nowrap">{fechaHora(registro.apertura)}</Td>
                <Td className="whitespace-nowrap">{fechaHora(registro.cierre)}</Td>
                <Td>{registro.montoEsperado !== null ? moneda(registro.montoEsperado) : '—'}</Td>
                <Td>{registro.montoContado !== null ? moneda(registro.montoContado) : '—'}</Td>
                <Td className={cn('font-semibold', (registro.diferencia ?? 0) < 0 ? 'text-peligro' : (registro.diferencia ?? 0) > 0 ? 'text-aviso' : '')}>
                  {registro.diferencia !== null ? moneda(registro.diferencia) : '—'}
                </Td>
                <Td>
                  <InsigniaEstado estado={registro.estado} />
                </Td>
              </Fila>
            ))}
          </tbody>
        </Tabla>
        <Paginador meta={historial?.meta} alCambiar={setPagina} />
      </Tarjeta>
      {caja && dialogo === 'movimiento' && <DialogoMovimiento caja={caja} alCerrar={() => setDialogo(null)} />}
      {caja && dialogo === 'cierre' && <DialogoCierre caja={caja} alCerrar={() => setDialogo(null)} />}
    </>
  );
}
