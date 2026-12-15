import { Column, Entity, Index, ManyToOne, OneToMany } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { columnaMonto } from '../../../comun/entidades/transformador-decimal';
import { MetodoPago } from '../../../comun/enumeraciones/finanzas.enum';
import { Sucursal } from '../../sucursales/entidades/sucursal.entidad';
import { Cliente } from '../../clientes/entidades/cliente.entidad';
import { Empleado } from '../../empleados/entidades/empleado.entidad';
import { DetalleVenta } from './detalle-venta.entidad';

@Entity('ventas')
@Index(['sucursalId', 'creadoEn'])
export class Venta extends EntidadBase {
  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal)
  sucursal: Sucursal;

  @Column('uuid', { nullable: true })
  clienteId: string | null;

  @ManyToOne(() => Cliente, { nullable: true })
  cliente: Cliente | null;

  @Column('uuid', { nullable: true })
  vendedorId: string | null;

  @ManyToOne(() => Empleado, { nullable: true })
  vendedor: Empleado | null;

  @Column('uuid', { nullable: true })
  atencionId: string | null;

  @Column('uuid', { nullable: true })
  cajaId: string | null;

  @Column({ type: 'enum', enum: MetodoPago })
  metodo: MetodoPago;

  @Column(columnaMonto)
  total: number;

  @Column('uuid', { nullable: true, unique: true })
  idLocal: string | null;

  @OneToMany(() => DetalleVenta, (detalle) => detalle.venta, { cascade: true })
  detalles: DetalleVenta[];
}
