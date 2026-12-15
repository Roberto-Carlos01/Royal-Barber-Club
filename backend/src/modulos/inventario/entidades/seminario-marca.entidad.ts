import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Marca } from './marca.entidad';

@Entity('seminarios_marca')
export class SeminarioMarca extends EntidadBase {
  @Column('uuid')
  marcaId: string;

  @ManyToOne(() => Marca, (marca) => marca.seminarios, { onDelete: 'CASCADE' })
  marca: Marca;

  @Column({ type: 'varchar', length: 200 })
  titulo: string;

  @Column({ type: 'date' })
  fecha: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;
}
