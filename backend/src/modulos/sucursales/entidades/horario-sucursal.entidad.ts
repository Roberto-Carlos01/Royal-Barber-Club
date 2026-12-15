import { Column, Entity, ManyToOne, Unique } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { Sucursal } from './sucursal.entidad';

@Entity('horarios_sucursal')
@Unique(['sucursalId', 'diaSemana'])
export class HorarioSucursal extends EntidadBase {
  @Column('uuid')
  sucursalId: string;

  @ManyToOne(() => Sucursal, (sucursal) => sucursal.horarios, { onDelete: 'CASCADE' })
  sucursal: Sucursal;

  @Column('smallint')
  diaSemana: number;

  @Column({ type: 'time' })
  horaApertura: string;

  @Column({ type: 'time' })
  horaCierre: string;
}
