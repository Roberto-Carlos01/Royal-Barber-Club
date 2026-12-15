import { Column, Entity, JoinColumn, ManyToOne, OneToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Cliente } from '../../clientes/entidades/cliente.entidad';
import { Atencion } from './atencion.entidad';

@Entity('valoraciones')
export class Valoracion extends EntidadBase {
  @Column('uuid', { unique: true })
  atencionId: string;

  @OneToOne(() => Atencion, (atencion) => atencion.valoracion, { onDelete: 'CASCADE' })
  @JoinColumn()
  atencion: Atencion;

  @Column('uuid')
  clienteId: string;

  @ManyToOne(() => Cliente)
  cliente: Cliente;

  @Column('smallint')
  puntuacion: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  comentario: string | null;
}
