import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Empleado } from './empleado.entidad';

@Entity('turnos_empleado')
export class TurnoEmpleado extends EntidadBase {
  @Column('uuid')
  empleadoId: string;

  @ManyToOne(() => Empleado, (empleado) => empleado.turnos, { onDelete: 'CASCADE' })
  empleado: Empleado;

  @Column('smallint')
  diaSemana: number;

  @Column({ type: 'time' })
  horaInicio: string;

  @Column({ type: 'time' })
  horaFin: string;
}
