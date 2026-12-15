import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, FindOptionsWhere, In, Repository } from 'typeorm';
import { Auditoria } from './entidades/auditoria.entidad';
import { FiltroAuditoriaDto } from './dto/filtro-auditoria.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { finDelDia, inicioDelDia } from '../../comun/utilidades/fechas';

@Injectable()
export class AuditoriaServicio {
  private readonly registro = new Logger(AuditoriaServicio.name);

  constructor(
    @InjectRepository(Auditoria)
    private readonly repositorio: Repository<Auditoria>,
  ) {}

  async registrar(datos: Partial<Auditoria>) {
    try {
      await this.repositorio.save(this.repositorio.create(datos));
    } catch (error) {
      this.registro.warn(`No se pudo registrar la auditoría: ${(error as Error).message}`);
    }
  }

  async listar(filtro: FiltroAuditoriaDto) {
    const condicion: FindOptionsWhere<Auditoria> = {};
    if (filtro.entidad) {
      condicion.entidad = filtro.entidad;
    }
    if (filtro.usuarioId) {
      condicion.usuarioId = filtro.usuarioId;
    }
    if (filtro.tipoEvento === 'ACCESOS') {
      condicion.tipoEvento = In(['INGRESO', 'SALIDA', 'INGRESO_FALLIDO']);
    } else if (filtro.tipoEvento) {
      condicion.tipoEvento = filtro.tipoEvento;
    }
    if (filtro.desde && filtro.hasta) {
      condicion.fecha = Between(inicioDelDia(filtro.desde), finDelDia(filtro.hasta));
    }
    const [datos, total] = await this.repositorio.findAndCount({
      where: condicion,
      order: { fecha: 'DESC' },
      skip: calcularSalto(filtro),
      take: filtro.limite,
    });
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }
}
