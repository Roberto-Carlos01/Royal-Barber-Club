import { Column, Entity, Index, ManyToOne, OneToMany } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { EstadoCita } from '../../../comun/enumeraciones/agenda.enum';
import { Cliente } from '../../clientes/entidades/cliente.entidad';
import { Empleado } from '../../empleados/entidades/empleado.entidad';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { DetalleCita } from './detalle-cita.entidad';

@Entity('citas')
@Index(['barberoId', 'inicio'])
@Index(['sucursalId', 'inicio'])
export class Cita extends EntidadBase {
  @Column({ type: 'varchar', length: 30, unique: true })
  codigoReferencia: string;

  @Column('uuid')
  clienteId: string;

  @ManyToOne(() => Cliente)
  cliente: Cliente;

  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column('uuid')
  barberoId: string;

  @ManyToOne(() => Empleado)
  barbero: Empleado;

  @Column({ type: 'timestamptz' })
  inicio: Date;

  @Column({ type: 'timestamptz' })
  fin: Date;

  @Column({ type: 'enum', enum: EstadoCita, default: EstadoCita.PENDIENTE })
  estado: EstadoCita;

  @Column({ type: 'text', nullable: true })
  detalles: string | null;

  @Column(columnaMonto)
  precioTotal: number;

  @Column(columnaMonto)
  montoAdelanto: number;

  @Column({ type: 'timestamptz', nullable: true })
  expiraEn: Date | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  motivoCancelacion: string | null;

  @Column({ default: false })
  recordatorio24Enviado: boolean;

  @Column({ default: false })
  recordatorio2Enviado: boolean;

  @OneToMany(() => DetalleCita, (detalle) => detalle.cita, { cascade: true })
  detallesServicio: DetalleCita[];
}
