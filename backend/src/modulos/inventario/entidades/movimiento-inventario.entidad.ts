import { Column, Entity, Index, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { TipoMovimientoInventario } from '../../../comun/enumeraciones/finanzas.enum';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { Producto } from './producto.entidad';

@Entity('movimientos_inventario')
@Index(['sucursalId', 'creadoEn'])
export class MovimientoInventario extends EntidadBase {
  @Column('uuid')
  productoId: string;

  @ManyToOne(() => Producto)
  producto: Producto;

  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column({ type: 'enum', enum: TipoMovimientoInventario })
  tipo: TipoMovimientoInventario;

  @Column('int')
  cantidad: number;

  @Column('int')
  saldoResultante: number;

  @Column({ type: 'varchar', length: 200 })
  motivo: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  referencia: string | null;

  @Column('uuid', { nullable: true })
  usuarioId: string | null;
}
