import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { Servicio } from '../../catalogo/entidades/servicio.entidad';
import { Combo } from '../../catalogo/entidades/combo.entidad';
import { Cita } from './cita.entidad';

@Entity('detalles_cita')
export class DetalleCita extends EntidadBase {
  @Column('uuid')
  citaId: string;

  @ManyToOne(() => Cita, (cita) => cita.detallesServicio, { onDelete: 'CASCADE' })
  cita: Cita;

  @Column('uuid', { nullable: true })
  servicioId: string | null;

  @ManyToOne(() => Servicio, { nullable: true })
  servicio: Servicio | null;

  @Column('uuid', { nullable: true })
  comboId: string | null;

  @ManyToOne(() => Combo, { nullable: true })
  combo: Combo | null;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column(columnaMonto)
  precioUnitario: number;

  @Column('int')
  duracionMinutos: number;
}
