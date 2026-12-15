import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { Servicio } from '../../catalogo/entidades/servicio.entidad';
import { Combo } from '../../catalogo/entidades/combo.entidad';
import { Atencion } from './atencion.entidad';

@Entity('detalles_atencion')
export class DetalleAtencion extends EntidadBase {
  @Column('uuid')
  atencionId: string;

  @ManyToOne(() => Atencion, (atencion) => atencion.detallesServicio, { onDelete: 'CASCADE' })
  atencion: Atencion;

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

  @Column(columnaMonto)
  descuento: number;

  @Column({ default: false })
  usaProductos: boolean;
}
