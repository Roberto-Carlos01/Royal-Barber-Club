import { Column, Entity, Index, ManyToOne, OneToMany } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto, transformadorDecimal } from '../../../comun/entidades/transformador-decimal';
import { EstadoCaja } from '../../../comun/enumeraciones/finanzas.enum';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { MovimientoCaja } from './movimiento-caja.entidad';

@Entity('cajas')
@Index(['sucursalId', 'estado'])
export class Caja extends EntidadBase {
  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column({ type: 'timestamptz' })
  apertura: Date;

  @Column({ type: 'timestamptz', nullable: true })
  cierre: Date | null;

  @Column(columnaMonto)
  montoInicial: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true, transformer: transformadorDecimal })
  montoEsperado: number | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true, transformer: transformadorDecimal })
  montoContado: number | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true, transformer: transformadorDecimal })
  diferencia: number | null;

  @Column({ type: 'enum', enum: EstadoCaja, default: EstadoCaja.ABIERTA })
  estado: EstadoCaja;

  @Column('uuid')
  abiertaPorId: string;

  @Column('uuid', { nullable: true })
  cerradaPorId: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  observaciones: string | null;

  @OneToMany(() => MovimientoCaja, (movimiento) => movimiento.caja)
  movimientos: MovimientoCaja[];
}
