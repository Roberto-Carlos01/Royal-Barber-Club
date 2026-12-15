import { Column, Entity, OneToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Rol } from '../../../comun/enumeraciones/rol.enum';
import { Empleado } from '../../empleados/entidades/empleado.entidad';
import { Cliente } from '../../clientes/entidades/cliente.entidad';

@Entity('usuarios')
export class Usuario extends EntidadBase {
  @Column({ type: 'varchar', length: 150, unique: true })
  correo: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  nombreUsuario: string;

  @Column({ select: false })
  contrasenaHash: string;

  @Column({ type: 'varchar', length: 150 })
  nombreCompleto: string;

  @Column({ type: 'enum', enum: Rol })
  rol: Rol;

  @Column({ default: false })
  correoVerificado: boolean;

  @Column({ default: true })
  activo: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  consentimientoDatosEn: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  ultimoAcceso: Date | null;

  @Column({ type: 'int', default: 0 })
  intentosFallidos: number;

  @Column({ type: 'timestamptz', nullable: true })
  bloqueadoHasta: Date | null;

  @OneToOne(() => Empleado, (empleado) => empleado.usuario)
  empleado?: Empleado;

  @OneToOne(() => Cliente, (cliente) => cliente.usuario)
  cliente?: Cliente;
}
