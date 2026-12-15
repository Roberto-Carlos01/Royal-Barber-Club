import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { Producto } from '../../inventario/entidades/producto.entidad';
import { Venta } from './venta.entidad';

@Entity('detalles_venta')
export class DetalleVenta extends EntidadBase {
  @Column('uuid')
  ventaId: string;

  @ManyToOne(() => Venta, (venta) => venta.detalles, { onDelete: 'CASCADE' })
  venta: Venta;

  @Column('uuid')
  productoId: string;

  @ManyToOne(() => Producto)
  producto: Producto;

  @Column('int')
  cantidad: number;

  @Column(columnaMonto)
  precioUnitario: number;

  @Column(columnaMonto)
  subtotal: number;
}
