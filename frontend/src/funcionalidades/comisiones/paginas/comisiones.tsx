import { useState } from 'react';
import { CheckCircle2, FileCheck2 } from 'lucide-react';
import { useConsulta, useListado, useMutacion, useSucursalActiva, enviar } from '@/api/consultas';
import { useSesion } from '@/almacen/sesion.almacen';
import type { Comision, Liquidacion, Paginado, ResumenComision } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando, EstadoVacio } from '@/componentes/comunes/estados';
import { Paginador } from '@/componentes/comunes/paginador';
import { TarjetaMetrica } from '@/componentes/comunes/tarjeta-metrica';
import { Confirmar } from '@/componentes/comunes/confirmar';
import { Tabla, Td, Th, Fila } from '@/componentes/ui/tabla';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { Entrada } from '@/componentes/ui/entrada';
import { Insignia } from '@/componentes/ui/insignia';
import { Pestanas, ListaPestanas, Pestana, ContenidoPestana } from '@/componentes/ui/pestanas';
import { dayjs, fecha, fechaHora, hoyIso, moneda } from '@/lib/utilidades';
import { Coins, TrendingUp } from 'lucide-react';

type ListaComisiones = Paginado<Comision> & { totalComisiones: number; totalGenerado: number };

export default function PaginaComisiones() {
  const sucursalId = useSucursalActiva();
  const esGestion = useSesion((estado) => estado.tieneRol('ADMINISTRADOR', 'ENCARGADO'));
  const [periodo, setPeriodo] = useState({ desde: dayjs().startOf('month').format('YYYY-MM-DD'), hasta: hoyIso() });
  const [pagina, setPagina] = useState(1);
  const [paginaLiquidaciones, setPaginaLiquidaciones] = useState(1);
  const filtro = { ...periodo, sucursalId };
  const { data: resumen, isLoading } = useConsulta<ResumenComision[]>(['comisiones', 'resumen'], '/comisiones/resumen', filtro, esGestion);
  const { data: detalle } = useConsulta<ListaComisiones>(['comisiones', 'detalle'], esGestion ? '/comisiones' : '/comisiones/mias', { ...filtro, pagina, limite: 15 });
  const { data: liquidaciones } = useListado<Liquidacion>(['comisiones', 'liquidaciones'], '/comisiones/liquidaciones', { sucursalId, pagina: paginaLiquidaciones, limite: 10 });
  const invalidar = [['comisiones']];
  const liquidar = useMutacion(
    (empleadoId: string) => enviar.post('/comisiones/liquidaciones', { empleadoId, periodoInicio: periodo.desde, periodoFin: periodo.hasta }),
    { exito: 'Liquidación generada', invalidar },
  );
  const pagar = useMutacion((id: string) => enviar.patch(`/comisiones/liquidaciones/${id}/pagar`), { exito: 'Liquidación marcada como pagada', invalidar });

  return (
    <>
      <EncabezadoPagina
        titulo="Comisiones"
        descripcion="50% en cortes generales y porcentaje reducido en servicios que usan productos de la barbería."
        acciones={
          <div className="flex gap-2">
            <Entrada type="date" className="w-40" value={periodo.desde} onChange={(evento) => setPeriodo({ ...periodo, desde: evento.target.value })} />
            <Entrada type="date" className="w-40" value={periodo.hasta} onChange={(evento) => setPeriodo({ ...periodo, hasta: evento.target.value })} />
          </div>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <TarjetaMetrica titulo="Comisiones del periodo" valor={moneda(detalle?.totalComisiones)} icono={Coins} />
        <TarjetaMetrica titulo="Total generado" valor={moneda(detalle?.totalGenerado)} icono={TrendingUp} tono="exito" />
      </div>
      <Pestanas defaultValue={esGestion ? 'resumen' : 'detalle'}>
        <ListaPestanas>
          {esGestion && <Pestana value="resumen">Por barbero</Pestana>}
          <Pestana value="detalle">Detalle</Pestana>
          <Pestana value="liquidaciones">Liquidaciones</Pestana>
        </ListaPestanas>
        {esGestion && (
          <ContenidoPestana value="resumen">
            <Tarjeta>
              {isLoading ? (
                <Cargando />
              ) : resumen?.length === 0 ? (
                <div className="p-6">
                  <EstadoVacio titulo="Sin comisiones en el periodo" />
                </div>
              ) : (
                <Tabla>
                  <thead>
                    <tr>
                      <Th>Barbero</Th>
                      <Th>Servicios / ventas</Th>
                      <Th>Generado</Th>
                      <Th>Comisión</Th>
                      <Th>Pendiente de pago</Th>
                      <Th />
                    </tr>
                  </thead>
                  <tbody>
                    {resumen?.map((fila) => (
                      <Fila key={fila.empleadoId}>
                        <Td className="font-semibold">{fila.nombre}</Td>
                        <Td>{fila.cantidad}</Td>
                        <Td>{moneda(fila.generado)}</Td>
                        <Td className="font-semibold text-primario">{moneda(fila.comision)}</Td>
                        <Td>{moneda(fila.pendiente)}</Td>
                        <Td>
                          <Boton
                            tamano="sm"
                            variante="contorno"
                            disabled={fila.pendiente <= 0}
                            cargando={liquidar.isPending && liquidar.variables === fila.empleadoId}
                            onClick={() => liquidar.mutate(fila.empleadoId)}
                          >
                            <FileCheck2 /> Liquidar
                          </Boton>
                        </Td>
                      </Fila>
                    ))}
                  </tbody>
                </Tabla>
              )}
            </Tarjeta>
          </ContenidoPestana>
        )}
        <ContenidoPestana value="detalle">
          <Tarjeta>
            {detalle?.datos.length === 0 ? (
              <div className="p-6">
                <EstadoVacio titulo="Sin comisiones en el periodo" />
              </div>
            ) : (
              <Tabla>
                <thead>
                  <tr>
                    <Th>Fecha</Th>
                    {esGestion && <Th>Barbero</Th>}
                    <Th>Concepto</Th>
                    <Th>Base</Th>
                    <Th>%</Th>
                    <Th>Comisión</Th>
                    <Th>Estado</Th>
                  </tr>
                </thead>
                <tbody>
                  {detalle?.datos.map((comision) => (
                    <Fila key={comision.id}>
                      <Td className="whitespace-nowrap">{fechaHora(comision.creadoEn)}</Td>
                      {esGestion && <Td>{comision.empleado?.nombreCompleto}</Td>}
                      <Td>{comision.concepto}</Td>
                      <Td>{moneda(comision.montoBase)}</Td>
                      <Td>{comision.porcentaje}%</Td>
                      <Td className="font-semibold">{moneda(comision.monto)}</Td>
                      <Td>{comision.liquidacionId ? <Insignia tono="exito">Liquidada</Insignia> : <Insignia tono="aviso">Pendiente</Insignia>}</Td>
                    </Fila>
                  ))}
                </tbody>
              </Tabla>
            )}
            <Paginador meta={detalle?.meta} alCambiar={setPagina} />
          </Tarjeta>
        </ContenidoPestana>
        <ContenidoPestana value="liquidaciones">
          <Tarjeta>
            {liquidaciones?.datos.length === 0 ? (
              <div className="p-6">
                <EstadoVacio titulo="Sin liquidaciones generadas" />
              </div>
            ) : (
              <Tabla>
                <thead>
                  <tr>
                    <Th>Barbero</Th>
                    <Th>Periodo</Th>
                    <Th>Total</Th>
                    <Th>Estado</Th>
                    {esGestion && <Th />}
                  </tr>
                </thead>
                <tbody>
                  {liquidaciones?.datos.map((liquidacion) => (
                    <Fila key={liquidacion.id}>
                      <Td className="font-semibold">{liquidacion.empleado?.nombreCompleto}</Td>
                      <Td>
                        {fecha(liquidacion.periodoInicio)} – {fecha(liquidacion.periodoFin)}
                      </Td>
                      <Td className="font-semibold">{moneda(liquidacion.total)}</Td>
                      <Td>
                        {liquidacion.pagadaEn ? <Insignia tono="exito">Pagada {fecha(liquidacion.pagadaEn)}</Insignia> : <Insignia tono="aviso">Por pagar</Insignia>}
                      </Td>
                      {esGestion && (
                        <Td>
                          {!liquidacion.pagadaEn && (
                            <Confirmar
                              titulo="Registrar pago"
                              mensaje={`Confirma que se pagó ${moneda(liquidacion.total)} a ${liquidacion.empleado?.nombreCompleto}.`}
                              alConfirmar={() => pagar.mutateAsync(liquidacion.id)}
                              disparador={(abrir) => (
                                <Boton tamano="sm" variante="exito" onClick={abrir}>
                                  <CheckCircle2 /> Pagar
                                </Boton>
                              )}
                            />
                          )}
                        </Td>
                      )}
                    </Fila>
                  ))}
                </tbody>
              </Tabla>
            )}
            <Paginador meta={liquidaciones?.meta} alCambiar={setPaginaLiquidaciones} />
          </Tarjeta>
        </ContenidoPestana>
      </Pestanas>
    </>
  );
}
