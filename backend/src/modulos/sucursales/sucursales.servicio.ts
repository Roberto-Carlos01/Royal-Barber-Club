import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Sucursal } from './entidades/sucursal.entidad';
import { HorarioSucursal } from './entidades/horario-sucursal.entidad';
import { ActualizarHorariosDto, ActualizarSucursalDto, CrearSucursalDto } from './dto/sucursal.dto';
import { horaAMinutos } from '../../comun/utilidades/fechas';

@Injectable()
export class SucursalesServicio {
  constructor(
    @InjectRepository(Sucursal)
    private readonly repositorio: Repository<Sucursal>,
    @InjectRepository(HorarioSucursal)
    private readonly horarios: Repository<HorarioSucursal>,
    private readonly fuenteDatos: DataSource,
  ) {}

  listar(soloActivas = false) {
    return this.repositorio.find({
      where: soloActivas ? { activa: true } : {},
      relations: { horarios: true },
      order: { nombre: 'ASC', horarios: { diaSemana: 'ASC' } },
    });
  }

  async obtener(id: string) {
    const sucursal = await this.repositorio.findOne({
      where: { id },
      relations: { horarios: true },
      order: { horarios: { diaSemana: 'ASC' } },
    });
    if (!sucursal) {
      throw new NotFoundException('Sucursal no encontrada');
    }
    return sucursal;
  }

  crear(dto: CrearSucursalDto) {
    return this.repositorio.save(this.repositorio.create(dto));
  }

  async actualizar(id: string, dto: ActualizarSucursalDto) {
    const sucursal = await this.obtener(id);
    Object.assign(sucursal, dto);
    return this.repositorio.save(sucursal);
  }

  async eliminar(id: string) {
    await this.obtener(id);
    await this.repositorio.softDelete(id);
    return { mensaje: 'Sucursal eliminada' };
  }

  async actualizarHorarios(id: string, dto: ActualizarHorariosDto) {
    await this.obtener(id);
    const dias = new Set<number>();
    for (const horario of dto.horarios) {
      if (dias.has(horario.diaSemana)) {
        throw new BadRequestException('No puede repetir el mismo día de la semana');
      }
      if (horaAMinutos(horario.horaApertura) >= horaAMinutos(horario.horaCierre)) {
        throw new BadRequestException('La hora de apertura debe ser anterior a la de cierre');
      }
      dias.add(horario.diaSemana);
    }
    await this.fuenteDatos.transaction(async (gestor) => {
      await gestor.getRepository(HorarioSucursal).delete({ sucursalId: id });
      await gestor
        .getRepository(HorarioSucursal)
        .save(dto.horarios.map((horario) => gestor.getRepository(HorarioSucursal).create({ ...horario, sucursalId: id })));
    });
    return this.obtener(id);
  }

  obtenerHorarioDelDia(sucursalId: string, diaSemana: number) {
    return this.horarios.findOne({ where: { sucursalId, diaSemana } });
  }
}
