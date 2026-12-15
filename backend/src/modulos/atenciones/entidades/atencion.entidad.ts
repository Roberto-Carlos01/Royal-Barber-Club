import { Column, Entity, Index, ManyToOne, OneToMany, OneToOne } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { EstadoAtencion } from '../../../comun/enumeraciones/agenda.enum';
import { Cliente } from '../../clientes/entidades/cliente.entidad';
import { Empleado } from '../../empleados/entidades/empleado.entidad';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { Cita } from '../../citas/entidades/cita.entidad';
import { DetalleAtencion } from './detalle-atencion.entidad';
import { Valoracion } from './valoracion.entidad';

@Entity('atenciones')
@Index(['sucursalId', 'inicio'])
export class Atencion extends EntidadBase {
  @Column('uuid', { nullable: true, unique: true })
  citaId: string | null;

  @ManyToOne(() => Cita, { nullable: true })
  cita: Cita | null;

  @Column('uuid', { nullable: true })
  clienteId: string | null;

  @ManyToOne(() => Cliente, { nullable: true })
  cliente: Cliente | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  nombreClienteLibre: string | null;

  @Column('uuid')
  barberoId: string;

  @ManyToOne(() => Empleado)
  barbero: Empleado;

  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column({ type: 'timestamptz' })
  inicio: Date;

  @Column({ type: 'timestamptz', nullable: true })
  fin: Date | null;

  @Column(columnaMonto)
  subtotal: number;

  @Column(columnaMonto)
  descuento: number;

  @Column(columnaMonto)
  total: number;

  @Column({ type: 'text', nullable: true })
  detalles: string | null;

  @Column({ type: 'enum', enum: EstadoAtencion, default: EstadoAtencion.EN_CURSO })
  estado: EstadoAtencion;

  @Column('uuid', { nullable: true, unique: true })
  idLocal: string | null;

  @OneToMany(() => DetalleAtencion, (detalle) => detalle.atencion, { cascade: true })
  detallesServicio: DetalleAtencion[];

  @OneToOne(() => Valoracion, (valoracion) => valoracion.atencion)
  valoracion?: Valoracion;
}
