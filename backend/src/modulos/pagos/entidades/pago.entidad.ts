import { Column, Entity, Index, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { EstadoPago, MetodoPago, TipoPago } from '../../../comun/enumeraciones/finanzas.enum';
import { Cita } from '../../citas/entidades/cita.entidad';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';

@Entity('pagos')
@Index(['estado', 'tipo'])
export class Pago extends EntidadBase {
  @Column({ type: 'enum', enum: TipoPago })
  tipo: TipoPago;

  @Column({ type: 'enum', enum: MetodoPago })
  metodo: MetodoPago;

  @Column(columnaMonto)
  monto: number;

  @Column({ type: 'enum', enum: EstadoPago, default: EstadoPago.PENDIENTE })
  estado: EstadoPago;

  @Column({ type: 'varchar', length: 30, unique: true })
  codigoReferencia: string;

  @Column({ type: 'text', nullable: true })
  qrContenido: string | null;

  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column('uuid', { nullable: true })
  citaId: string | null;

  @ManyToOne(() => Cita, { nullable: true })
  cita: Cita | null;

  @Column('uuid', { nullable: true })
  atencionId: string | null;

  @Column('uuid', { nullable: true })
  ventaId: string | null;

  @Column('uuid', { nullable: true })
  cajaId: string | null;

  @Column('uuid', { nullable: true })
  confirmadoPorId: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  confirmadoEn: Date | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  observacion: string | null;
}
