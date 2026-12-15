import { Column, Entity, JoinColumn, ManyToOne, OneToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Usuario } from '../../usuarios/entidades/usuario.entidad';
import { Empleado } from '../../empleados/entidades/empleado.entidad';

@Entity('clientes')
export class Cliente extends EntidadBase {
  @Column('uuid', { nullable: true, unique: true })
  usuarioId: string | null;

  @OneToOne(() => Usuario, (usuario) => usuario.cliente, { nullable: true })
  @JoinColumn()
  usuario: Usuario | null;

  @Column({ type: 'varchar', length: 150 })
  nombreCompleto: string;

  @Column({ type: 'varchar', length: 20, nullable: true, unique: true })
  ci: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  telefono: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  oficio: string | null;

  @Column({ type: 'date', nullable: true })
  fechaNacimiento: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  fotoUrl: string | null;

  @Column('uuid', { nullable: true })
  barberoPreferidoId: string | null;

  @ManyToOne(() => Empleado, { nullable: true })
  barberoPreferido: Empleado | null;

  @Column({ type: 'int', default: 0 })
  puntos: number;

  @Column({ default: false })
  esFrecuente: boolean;

  @Column({ default: true })
  aceptaPromociones: boolean;
}
