import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('auditoria')
@Index(['entidad', 'fecha'])
@Index(['tipoEvento', 'fecha'])
export class Auditoria {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { nullable: true })
  usuarioId: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  usuarioNombre: string | null;

  @Column({ type: 'varchar', length: 30, default: 'ACCION' })
  tipoEvento: string;

  @Column({ type: 'varchar', length: 10 })
  accion: string;

  @Column({ type: 'varchar', length: 80 })
  entidad: string;

  @Column({ type: 'varchar', length: 200 })
  ruta: string;

  @Column({ type: 'jsonb', nullable: true })
  datos: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  ip: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  navegador: string | null;

  @Column({ type: 'int' })
  codigoEstado: number;

  @CreateDateColumn({ type: 'timestamptz' })
  fecha: Date;
}
