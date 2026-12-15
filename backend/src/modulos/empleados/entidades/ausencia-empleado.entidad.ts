import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { TipoAusencia } from '../../../comun/enumeraciones/empleado.enum';
import { Empleado } from './empleado.entidad';

@Entity('ausencias_empleado')
export class AusenciaEmpleado extends EntidadBase {
  @Column('uuid')
  empleadoId: string;

  @ManyToOne(() => Empleado, { onDelete: 'CASCADE' })
  empleado: Empleado;

  @Column({ type: 'enum', enum: TipoAusencia })
  tipo: TipoAusencia;

  @Column({ type: 'date' })
  fechaInicio: string;

  @Column({ type: 'date' })
  fechaFin: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  motivo: string | null;

  @Column('uuid', { nullable: true })
  aprobadoPorId: string | null;
}
