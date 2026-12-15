import { Column, Entity, Index, ManyToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { CanalNotificacion } from '../../../comun/enumeraciones/notificacion.enum';
import { Usuario } from '../../usuarios/entidades/usuario.entidad';

@Entity('notificaciones')
@Index(['usuarioId', 'leidaEn'])
export class Notificacion extends EntidadBase {
  @Column('uuid')
  usuarioId: string;

  @ManyToOne(() => Usuario, { onDelete: 'CASCADE' })
  usuario: Usuario;

  @Column({ type: 'enum', enum: CanalNotificacion })
  canal: CanalNotificacion;

  @Column({ type: 'varchar', length: 60 })
  tipo: string;

  @Column({ type: 'varchar', length: 150 })
  titulo: string;

  @Column({ type: 'text' })
  mensaje: string;

  @Column({ type: 'timestamptz', nullable: true })
  enviadaEn: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  leidaEn: Date | null;
}
