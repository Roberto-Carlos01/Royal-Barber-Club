import { Column, Entity, ManyToOne, Unique } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { Producto } from './producto.entidad';

@Entity('stock_sucursal')
@Unique(['productoId', 'sucursalId'])
export class StockSucursal extends EntidadBase {
  @Column('uuid')
  productoId: string;

  @ManyToOne(() => Producto, { onDelete: 'CASCADE' })
  producto: Producto;

  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column({ type: 'int', default: 0 })
  cantidad: number;

  @Column({ type: 'int', default: 5 })
  stockMinimo: number;
}
