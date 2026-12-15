import { Column, Entity } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto, transformadorDecimal } from '../../../comun/entidades/transformador-decimal';

@Entity('servicios')
export class Servicio extends EntidadBase {
  @Column({ type: 'varchar', length: 120, unique: true })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  categoria: string | null;

  @Column(columnaMonto)
  precio: number;

  @Column('int')
  duracionMinutos: number;

  @Column({ default: false })
  usaProductos: boolean;

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true, transformer: transformadorDecimal })
  porcentajeComision: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  imagenUrl: string | null;

  @Column({ default: true })
  activo: boolean;
}
