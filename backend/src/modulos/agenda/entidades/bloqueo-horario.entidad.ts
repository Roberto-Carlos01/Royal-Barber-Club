import { Column, Entity, Index, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { Empleado } from '../../empleados/entidades/empleado.entidad';

@Entity('bloqueos_horario')
@Index(['sucursalId', 'inicio'])
export class BloqueoHorario extends EntidadBase {
  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column('uuid', { nullable: true })
  empleadoId: string | null;

  @ManyToOne(() => Empleado, { nullable: true })
  empleado: Empleado | null;

  @Column({ type: 'timestamptz' })
  inicio: Date;

  @Column({ type: 'timestamptz' })
  fin: Date;

  @Column({ type: 'varchar', length: 200 })
  motivo: string;

  @Column('uuid', { nullable: true })
  capacitacionId: string | null;
}
