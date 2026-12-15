import { EntityManager } from 'typeorm';
import { StockSucursal } from '../../modulos/inventario/entidades/stock-sucursal.entidad';
import { LoteProducto } from '../../modulos/inventario/entidades/lote-producto.entidad';
import { MovimientoInventario } from '../../modulos/inventario/entidades/movimiento-inventario.entidad';
import { TipoMovimientoInventario } from '../../comun/enumeraciones/finanzas.enum';
import { EstructuraSembrada } from './semilla-estructura';
import { codigoSeed, fechaEn, fechaTexto, obtenerOCrear } from './semillas-utilidades';

export async function sembrarInventario(gestor: EntityManager, estructura: EstructuraSembrada): Promise<void> {
  const { senkata, villaAdela, productos, admin } = estructura;
  const sucursales = [senkata, villaAdela];

  // Stock por sucursal (36 registros): deja 4 productos con bajo stock para probar alertas
  for (let pIdx = 0; pIdx < productos.length; pIdx++) {
    const producto = productos[pIdx];
    for (let sIdx = 0; sIdx < sucursales.length; sIdx++) {
      const esBajoStock = pIdx < 2 && sIdx === 0 ? true : pIdx === 3 && sIdx === 1;
      await obtenerOCrear(
        gestor,
        StockSucursal,
        { productoId: producto.id, sucursalId: sucursales[sIdx].id },
        {
          cantidad: esBajoStock ? 3 : 24 + ((pIdx + sIdx) % 12),
          stockMinimo: 5,
        },
      );
    }
  }

  // Lotes con vencimiento (36 lotes)
  const repoLotes = gestor.getRepository(LoteProducto);
  if ((await repoLotes.count()) < 30) {
    for (let i = 0; i < 36; i++) {
      const producto = productos[i % productos.length];
      const sucursal = sucursales[i % sucursales.length];
      const diasVencimiento = i < 4 ? 10 + i * 5 : 60 + i * 10;
      await repoLotes.save(
        repoLotes.create({
          productoId: producto.id,
          sucursalId: sucursal.id,
          cantidad: 8 + (i % 15),
          fechaVencimiento: fechaTexto(diasVencimiento),
        }),
      );
    }
  }

  // Movimientos de inventario previos (45 movimientos entre entradas, ajustes y transferencias)
  const repoMov = gestor.getRepository(MovimientoInventario);
  if ((await repoMov.count()) < 30) {
    for (let i = 0; i < 45; i++) {
      const producto = productos[i % productos.length];
      const sucursal = sucursales[i % sucursales.length];
      const tipo =
        i % 5 === 0
          ? TipoMovimientoInventario.TRANSFERENCIA
          : i % 4 === 0
            ? TipoMovimientoInventario.AJUSTE
            : TipoMovimientoInventario.ENTRADA;
      const cantidad = tipo === TipoMovimientoInventario.AJUSTE ? -2 : 10 + (i % 10);
      await repoMov.save(
        repoMov.create({
          productoId: producto.id,
          sucursalId: sucursal.id,
          tipo,
          cantidad,
          saldoResultante: 20 + (i % 15),
          motivo:
            tipo === TipoMovimientoInventario.ENTRADA
              ? 'Compra a proveedor autorizado'
              : tipo === TipoMovimientoInventario.TRANSFERENCIA
                ? 'Transferencia interna entre sucursales'
                : 'Ajuste por conteo físico de inventario',
          referencia: codigoSeed('INV', i + 1),
          usuarioId: admin.id,
          creadoEn: fechaEn(-(45 - i), 10, i % 50),
        }),
      );
    }
  }
}
