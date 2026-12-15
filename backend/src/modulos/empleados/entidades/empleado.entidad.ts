import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { CargoEmpleado, EstadoEmpleado, TipoHorario } from '../../../comun/enumeraciones/empleado.enum';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { Usuario } from '../../usuarios/entidades/usuario.entidad';
import { TurnoEmpleado } from './turno-empleado.entidad';

@Entity('empleados')
export class Empleado extends EntidadBase {
  @Column('uuid', { nullable: true, unique: true })
  usuarioId: string | null;

  @OneToOne(() => Usuario, (usuario) => usuario.empleado)
  @JoinColumn()
  usuario: Usuario;

  @Column({ type: 'varchar', length: 150 })
  nombreCompleto: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  ci: string;

  @Column({ type: 'varchar', length: 20 })
  telefono: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  direccion: string | null;

  @Column({ type: 'date', nullable: true })
  fechaNacimiento: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  fotoUrl: string | null;

  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column({ type: 'enum', enum: CargoEmpleado, default: CargoEmpleado.BARBERO })
  cargo: CargoEmpleado;

  @Column({ type: 'enum', enum: TipoHorario, default: TipoHorario.COMPLETO })
  tipoHorario: TipoHorario;

  @Column({ type: 'enum', enum: EstadoEmpleado, default: EstadoEmpleado.ACTIVO })
  estado: EstadoEmpleado;

  @OneToMany(() => TurnoEmpleado, (turno) => turno.empleado, { cascade: true })
  turnos: TurnoEmpleado[];
}
