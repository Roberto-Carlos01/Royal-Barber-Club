import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { Producto } from './producto.entidad';

@Entity('lotes_producto')
export class LoteProducto extends EntidadBase {
  @Column('uuid')
  productoId: string;

  @ManyToOne(() => Producto, { onDelete: 'CASCADE' })
  producto: Producto;

  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column('int')
  cantidad: number;

  @Column({ type: 'date' })
  fechaVencimiento: string;
}
