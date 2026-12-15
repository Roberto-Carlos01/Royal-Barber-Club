import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { MetodoPago, TipoMovimientoCaja } from '../../../comun/enumeraciones/finanzas.enum';
import { Caja } from './caja.entidad';

@Entity('movimientos_caja')
export class MovimientoCaja extends EntidadBase {
  @Column('uuid')
  cajaId: string;

  @ManyToOne(() => Caja, (caja) => caja.movimientos, { onDelete: 'CASCADE' })
  caja: Caja;

  @Column({ type: 'enum', enum: TipoMovimientoCaja })
  tipo: TipoMovimientoCaja;

  @Column({ type: 'varchar', length: 200 })
  concepto: string;

  @Column(columnaMonto)
  monto: number;

  @Column({ type: 'enum', enum: MetodoPago })
  metodo: MetodoPago;

  @Column('uuid', { nullable: true })
  pagoId: string | null;

  @Column('uuid', { nullable: true })
  usuarioId: string | null;

  @Column('uuid', { nullable: true, unique: true })
  idLocal: string | null;
}
