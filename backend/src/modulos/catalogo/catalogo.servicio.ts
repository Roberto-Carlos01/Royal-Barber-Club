import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, In, Repository } from 'typeorm';
import { Servicio } from './entidades/servicio.entidad';
import { Combo } from './entidades/combo.entidad';
import {
  ActualizarComboDto,
  ActualizarServicioDto,
  CrearComboDto,
  CrearServicioDto,
  FiltroCatalogoDto,
} from './dto/catalogo.dto';
import { EstadoCombo } from '../../comun/enumeraciones/agenda.enum';
import { aplicarDescuento, redondear } from '../../comun/utilidades/monto';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';
import { ahoraLocal } from '../../comun/utilidades/fechas';

export interface ItemCotizado {
  servicioId: string | null;
  comboId: string | null;
  nombre: string;
  precioLista: number;
  precioUnitario: number;
  descuento: number;
  duracionMinutos: number;
  usaProductos: boolean;
  porcentajeComision: number | null;
}

export interface Cotizacion {
  items: ItemCotizado[];
  subtotal: number;
  descuento: number;
  total: number;
  duracionTotal: number;
}

@Injectable()
export class CatalogoServicio {
  constructor(
    @InjectRepository(Servicio)
    private readonly servicios: Repository<Servicio>,
    @InjectRepository(Combo)
    private readonly combos: Repository<Combo>,
  ) {}

  async listarServicios(filtro: FiltroCatalogoDto) {
    const base = filtro.soloActivos ? { activo: true } : {};
    const [datos, total] = await this.servicios.findAndCount({
      where: filtro.buscar ? { ...base, nombre: ILike(`%${filtro.buscar}%`) } : base,
      order: { categoria: 'ASC', nombre: 'ASC' },
      skip: calcularSalto(filtro),
      take: filtro.limite,
    });
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async obtenerServicio(id: string) {
    const servicio = await this.servicios.findOne({ where: { id } });
    if (!servicio) {
      throw new NotFoundException('Servicio no encontrado');
    }
    return servicio;
  }

  crearServicio(dto: CrearServicioDto) {
    return this.servicios.save(this.servicios.create(dto));
  }

  async actualizarServicio(id: string, dto: ActualizarServicioDto) {
    const servicio = await this.obtenerServicio(id);
    Object.assign(servicio, dto);
    return this.servicios.save(servicio);
  }

  async eliminarServicio(id: string) {
    await this.obtenerServicio(id);
    await this.servicios.softDelete(id);
    return { mensaje: 'Servicio eliminado' };
  }

  async listarCombos(filtro: FiltroCatalogoDto) {
    const [datos, total] = await this.combos.findAndCount({
      where: filtro.soloActivos ? { estado: EstadoCombo.ACTIVO } : {},
      order: { nombre: 'ASC' },
      skip: calcularSalto(filtro),
      take: filtro.limite,
    });
    const vigentes = filtro.soloActivos ? datos.filter((combo) => this.comboVigente(combo)) : datos;
    return paginar(vigentes.map((combo) => this.presentarCombo(combo)), total, filtro.pagina, filtro.limite);
  }

  async obtenerCombo(id: string) {
    const combo = await this.combos.findOne({ where: { id } });
    if (!combo) {
      throw new NotFoundException('Combo no encontrado');
    }
    return this.presentarCombo(combo);
  }

  async crearCombo(dto: CrearComboDto) {
    this.validarFechasCombo(dto.fechaInicio, dto.fechaFin);
    const servicios = await this.cargarServicios(dto.serviciosIds);
    const { serviciosIds, ...datos } = dto;
    const combo = await this.combos.save(this.combos.create({ ...datos, servicios }));
    return this.obtenerCombo(combo.id);
  }

  async actualizarCombo(id: string, dto: ActualizarComboDto) {
    const combo = await this.combos.findOne({ where: { id } });
    if (!combo) {
      throw new NotFoundException('Combo no encontrado');
    }
    const { serviciosIds, ...datos } = dto;
    Object.assign(combo, datos);
    this.validarFechasCombo(combo.fechaInicio, combo.fechaFin);
    if (serviciosIds) {
      combo.servicios = await this.cargarServicios(serviciosIds);
    }
    await this.combos.save(combo);
    return this.obtenerCombo(id);
  }

  async eliminarCombo(id: string) {
    await this.obtenerCombo(id);
    await this.combos.softDelete(id);
    return { mensaje: 'Combo eliminado' };
  }

  async cotizar(serviciosIds: string[] = [], combosIds: string[] = []): Promise<Cotizacion> {
    if (serviciosIds.length === 0 && combosIds.length === 0) {
      throw new BadRequestException('Debe seleccionar al menos un servicio o combo');
    }
    const items: ItemCotizado[] = [];
    if (serviciosIds.length > 0) {
      const servicios = await this.servicios.find({ where: { id: In(serviciosIds), activo: true } });
      for (const id of serviciosIds) {
        const servicio = servicios.find((registro) => registro.id === id);
        if (!servicio) {
          throw new BadRequestException('Uno de los servicios seleccionados no está disponible');
        }
        items.push({
          servicioId: servicio.id,
          comboId: null,
          nombre: servicio.nombre,
          precioLista: servicio.precio,
          precioUnitario: servicio.precio,
          descuento: 0,
          duracionMinutos: servicio.duracionMinutos,
          usaProductos: servicio.usaProductos,
          porcentajeComision: servicio.porcentajeComision,
        });
      }
    }
    if (combosIds.length > 0) {
      const combos = await this.combos.find({ where: { id: In(combosIds), estado: EstadoCombo.ACTIVO } });
      for (const id of combosIds) {
        const combo = combos.find((registro) => registro.id === id);
        if (!combo || !this.comboVigente(combo)) {
          throw new BadRequestException('Uno de los combos seleccionados no está vigente');
        }
        const presentado = this.presentarCombo(combo);
        items.push({
          servicioId: null,
          comboId: combo.id,
          nombre: combo.nombre,
          precioLista: presentado.precioOriginal,
          precioUnitario: presentado.precioFinal,
          descuento: redondear(presentado.precioOriginal - presentado.precioFinal),
          duracionMinutos: presentado.duracionTotal,
          usaProductos: combo.servicios.some((servicio) => servicio.usaProductos),
          porcentajeComision: null,
        });
      }
    }
    const subtotal = redondear(items.reduce((suma, item) => suma + item.precioLista, 0));
    const total = redondear(items.reduce((suma, item) => suma + item.precioUnitario, 0));
    return {
      items,
      subtotal,
      descuento: redondear(subtotal - total),
      total,
      duracionTotal: items.reduce((suma, item) => suma + item.duracionMinutos, 0),
    };
  }

  presentarCombo(combo: Combo) {
    const precioOriginal = redondear(combo.servicios.reduce((suma, servicio) => suma + servicio.precio, 0));
    return {
      ...combo,
      precioOriginal,
      precioFinal: aplicarDescuento(precioOriginal, combo.porcentajeDescuento),
      duracionTotal: combo.servicios.reduce((suma, servicio) => suma + servicio.duracionMinutos, 0),
      vigente: this.comboVigente(combo),
    };
  }

  private comboVigente(combo: Combo) {
    const hoy = ahoraLocal().format('YYYY-MM-DD');
    return (
      combo.estado === EstadoCombo.ACTIVO &&
      (!combo.fechaInicio || combo.fechaInicio <= hoy) &&
      (!combo.fechaFin || combo.fechaFin >= hoy)
    );
  }

  private async cargarServicios(ids: string[]) {
    const servicios = await this.servicios.find({ where: { id: In(ids) } });
    if (servicios.length !== ids.length) {
      throw new BadRequestException('Algunos servicios del combo no existen');
    }
    return servicios;
  }

  private validarFechasCombo(inicio?: string | null, fin?: string | null) {
    if (inicio && fin && inicio > fin) {
      throw new BadRequestException('La fecha de inicio del combo debe ser anterior a la fecha de fin');
    }
  }
}
