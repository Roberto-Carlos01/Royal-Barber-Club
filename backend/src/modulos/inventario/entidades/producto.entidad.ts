import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { Marca } from './marca.entidad';

@Entity('productos')
export class Producto extends EntidadBase {
  @Column({ type: 'varchar', length: 150 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true, unique: true })
  codigo: string | null;

  @Column(columnaMonto)
  precioVenta: number;

  @Column(columnaMonto)
  costo: number;

  @Column('uuid', { nullable: true })
  marcaId: string | null;

  @ManyToOne(() => Marca, (marca) => marca.productos, { nullable: true })
  marca: Marca | null;

  @Column({ default: false })
  controlaVencimiento: boolean;

  @Column({ default: true })
  activo: boolean;
}
