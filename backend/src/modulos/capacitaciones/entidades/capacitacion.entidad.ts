import { Column, Entity, JoinTable, ManyToMany, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { TipoCapacitacion } from '../../../comun/enumeraciones/empleado.enum';
import { Empleado } from '../../empleados/entidades/empleado.entidad';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { Marca } from '../../inventario/entidades/marca.entidad';

@Entity('capacitaciones')
export class Capacitacion extends EntidadBase {
  @Column({ type: 'enum', enum: TipoCapacitacion, default: TipoCapacitacion.CAPACITACION })
  tipo: TipoCapacitacion;

  @Column({ type: 'varchar', length: 200 })
  tematica: string;

  @Column({ type: 'date' })
  fecha: string;

  @Column({ type: 'time' })
  horaInicio: string;

  @Column({ type: 'time' })
  horaFin: string;

  @Column({ type: 'varchar', length: 200 })
  lugar: string;

  @Column({ type: 'varchar', length: 150 })
  instructor: string;

  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column('uuid', { nullable: true })
  marcaId: string | null;

  @ManyToOne(() => Marca, { nullable: true })
  marca: Marca | null;

  @Column({ default: false })
  bloquearAgenda: boolean;

  @ManyToMany(() => Empleado)
  @JoinTable({ name: 'capacitaciones_asistentes' })
  asistentes: Empleado[];
}
