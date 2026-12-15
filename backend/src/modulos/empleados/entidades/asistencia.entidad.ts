import { Column, Entity, ManyToOne, Unique } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Empleado } from './empleado.entidad';

@Entity('asistencias')
@Unique(['empleadoId', 'fecha'])
export class Asistencia extends EntidadBase {
  @Column('uuid')
  empleadoId: string;

  @ManyToOne(() => Empleado, { onDelete: 'CASCADE' })
  empleado: Empleado;

  @Column({ type: 'date' })
  fecha: string;

  @Column({ type: 'timestamptz' })
  horaIngreso: Date;

  @Column({ type: 'timestamptz', nullable: true })
  horaSalida: Date | null;
}
