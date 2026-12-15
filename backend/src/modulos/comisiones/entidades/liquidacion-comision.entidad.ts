import { Column, Entity, ManyToOne, OneToMany } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { Empleado } from '../../empleados/entidades/empleado.entidad';
import { Comision } from './comision.entidad';

@Entity('liquidaciones_comision')
export class LiquidacionComision extends EntidadBase {
  @Column('uuid')
  empleadoId: string;

  @ManyToOne(() => Empleado)
  empleado: Empleado;

  @Column({ type: 'date' })
  periodoInicio: string;

  @Column({ type: 'date' })
  periodoFin: string;

  @Column(columnaMonto)
  total: number;

  @Column({ type: 'timestamptz', nullable: true })
  pagadaEn: Date | null;

  @OneToMany(() => Comision, (comision) => comision.liquidacion)
  comisiones: Comision[];
}
