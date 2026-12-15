import { Column, Entity, OneToMany } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { HorarioSucursal } from './horario-sucursal.entidad';

@Entity('sucursales')
export class Sucursal extends EntidadBase {
  @Column({ type: 'varchar', length: 100, unique: true })
  nombre: string;

  @Column({ type: 'varchar', length: 200 })
  direccion: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  telefono: string | null;

  @Column({ default: true })
  activa: boolean;

  @OneToMany(() => HorarioSucursal, (horario) => horario.sucursal, { cascade: true })
  horarios: HorarioSucursal[];
}
