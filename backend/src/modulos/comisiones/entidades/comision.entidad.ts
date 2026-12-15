import { Column, Entity, Index, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto, transformadorDecimal } from '../../../comun/entidades/transformador-decimal';
import { Empleado } from '../../empleados/entidades/empleado.entidad';
import { LiquidacionComision } from './liquidacion-comision.entidad';

@Entity('comisiones')
@Index(['empleadoId', 'creadoEn'])
export class Comision extends EntidadBase {
  @Column('uuid')
  empleadoId: string;

  @ManyToOne(() => Empleado)
  empleado: Empleado;

  @Column('uuid')
  sucursalId: string;

  @Column('uuid', { nullable: true })
  atencionId: string | null;

  @Column('uuid', { nullable: true })
  ventaId: string | null;

  @Column({ type: 'varchar', length: 150 })
  concepto: string;

  @Column(columnaMonto)
  montoBase: number;

  @Column({ type: 'numeric', precision: 5, scale: 2, transformer: transformadorDecimal })
  porcentaje: number;

  @Column(columnaMonto)
  monto: number;

  @Column('uuid', { nullable: true })
  liquidacionId: string | null;

  @ManyToOne(() => LiquidacionComision, (liquidacion) => liquidacion.comisiones, { nullable: true })
  liquidacion: LiquidacionComision | null;
}
