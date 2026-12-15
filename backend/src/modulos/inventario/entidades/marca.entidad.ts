import { Column, Entity, OneToMany } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';
import { SeminarioMarca } from './seminario-marca.entidad';
import { Producto } from './producto.entidad';

@Entity('marcas')
export class Marca extends EntidadBase {
  @Column({ type: 'varchar', length: 120, unique: true })
  nombre: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  contacto: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  telefono: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  correo: string | null;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @OneToMany(() => SeminarioMarca, (seminario) => seminario.marca)
  seminarios: SeminarioMarca[];

  @OneToMany(() => Producto, (producto) => producto.marca)
  productos: Producto[];
}
