import { Column, Entity } from 'typeorm';
import { EntidadBase } from '../../../comun/entidades/entidad-base';

@Entity('configuracion_negocio')
export class ConfiguracionNegocio extends EntidadBase {
  @Column({ type: 'varchar', length: 60, unique: true })
  clave: string;

  @Column({ type: 'text' })
  valor: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  descripcion: string | null;
}
