import { Column, Entity, JoinTable, ManyToMany } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { transformadorDecimal } from '../../../comun/entidades/transformador-decimal';
import { EstadoCombo } from '../../../comun/enumeraciones/agenda.enum';
import { Servicio } from './servicio.entidad';

@Entity('combos')
export class Combo extends EntidadBase {
  @Column({ type: 'varchar', length: 120, unique: true })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'numeric', precision: 5, scale: 2, transformer: transformadorDecimal })
  porcentajeDescuento: number;

  @Column({ type: 'enum', enum: EstadoCombo, default: EstadoCombo.ACTIVO })
  estado: EstadoCombo;

  @Column({ type: 'date', nullable: true })
  fechaInicio: string | null;

  @Column({ type: 'date', nullable: true })
  fechaFin: string | null;

  @ManyToMany(() => Servicio, { eager: true })
  @JoinTable({ name: 'combos_servicios' })
  servicios: Servicio[];
}
