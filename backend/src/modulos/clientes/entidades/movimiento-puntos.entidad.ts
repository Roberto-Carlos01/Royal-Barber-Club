import { Column, Entity, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { TipoMovimientoPuntos } from '../../../comun/enumeraciones/finanzas.enum';
import { Cliente } from './cliente.entidad';

@Entity('movimientos_puntos')
export class MovimientoPuntos extends EntidadBase {
  @Column('uuid')
  clienteId: string;

  @ManyToOne(() => Cliente, { onDelete: 'CASCADE' })
  cliente: Cliente;

  @Column({ type: 'enum', enum: TipoMovimientoPuntos })
  tipo: TipoMovimientoPuntos;

  @Column('int')
  puntos: number;

  @Column('uuid', { nullable: true })
  atencionId: string | null;

  @Column({ type: 'varchar', length: 200 })
  descripcion: string;
}
