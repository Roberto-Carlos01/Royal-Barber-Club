import { Column, Entity, Index, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { TipoToken } from '../../../comun/enumeraciones/notificacion.enum';
import { Usuario } from './usuario.entidad';

@Entity('tokens_usuario')
export class TokenUsuario extends EntidadBase {
  @Column('uuid')
  usuarioId: string;

  @ManyToOne(() => Usuario, { onDelete: 'CASCADE' })
  usuario: Usuario;

  @Column({ type: 'enum', enum: TipoToken })
  tipo: TipoToken;

  @Index()
  @Column({ type: 'varchar', length: 64 })
  hash: string;

  @Column({ type: 'timestamptz' })
  expiraEn: Date;

  @Column({ type: 'timestamptz', nullable: true })
  usadoEn: Date | null;
}
