import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { Marca } from './entidades/marca.entidad';
import { SeminarioMarca } from './entidades/seminario-marca.entidad';
import { Producto } from './entidades/producto.entidad';
import {
  ActualizarMarcaDto,
  ActualizarProductoDto,
  CrearMarcaDto,
  CrearProductoDto,
  CrearSeminarioDto,
  FiltroProductosDto,
} from './dto/inventario.dto';
import { PaginacionDto, calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';

@Injectable()
export class MarcasProductosServicio {
  constructor(
    @InjectRepository(Marca)
    private readonly marcas: Repository<Marca>,
    @InjectRepository(SeminarioMarca)
    private readonly seminarios: Repository<SeminarioMarca>,
    @InjectRepository(Producto)
    private readonly productos: Repository<Producto>,
  ) {}

  async listarMarcas(filtro: PaginacionDto) {
    const consulta = this.marcas
      .createQueryBuilder('marca')
      .loadRelationCountAndMap('marca.cantidadProductos', 'marca.productos')
      .orderBy('marca.nombre', 'ASC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (filtro.buscar) {
      consulta.where('marca.nombre ILIKE :buscar', { buscar: `%${filtro.buscar}%` });
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async obtenerMarca(id: string) {
    const marca = await this.marcas.findOne({ where: { id }, relations: { seminarios: true } });
    if (!marca) {
      throw new NotFoundException('Marca no encontrada');
    }
    const productos = await this.productos.find({ where: { marcaId: id }, order: { nombre: 'ASC' } });
    return { ...marca, productos };
  }

  crearMarca(dto: CrearMarcaDto) {
    return this.marcas.save(this.marcas.create(dto));
  }

  async actualizarMarca(id: string, dto: ActualizarMarcaDto) {
    await this.obtenerMarca(id);
    await this.marcas.update(id, dto);
    return this.obtenerMarca(id);
  }

  async eliminarMarca(id: string) {
    await this.obtenerMarca(id);
    await this.marcas.softDelete(id);
    return { mensaje: 'Marca eliminada' };
  }

  async crearSeminario(marcaId: string, dto: CrearSeminarioDto) {
    await this.obtenerMarca(marcaId);
    return this.seminarios.save(this.seminarios.create({ ...dto, marcaId }));
  }

  async eliminarSeminario(marcaId: string, id: string) {
    const seminario = await this.seminarios.findOne({ where: { id, marcaId } });
    if (!seminario) {
      throw new NotFoundException('Seminario no encontrado');
    }
    await this.seminarios.delete(id);
    return { mensaje: 'Seminario eliminado' };
  }

  async listarProductos(filtro: FiltroProductosDto) {
    const consulta = this.productos
      .createQueryBuilder('producto')
      .leftJoinAndSelect('producto.marca', 'marca')
      .orderBy('producto.nombre', 'ASC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (filtro.marcaId) {
      consulta.andWhere('producto.marcaId = :marcaId', { marcaId: filtro.marcaId });
    }
    if (filtro.buscar) {
      consulta.andWhere(
        new Brackets((condicion) =>
          condicion
            .where('producto.nombre ILIKE :buscar', { buscar: `%${filtro.buscar}%` })
            .orWhere('producto.codigo ILIKE :buscar', { buscar: `%${filtro.buscar}%` }),
        ),
      );
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async obtenerProducto(id: string) {
    const producto = await this.productos.findOne({ where: { id }, relations: { marca: true } });
    if (!producto) {
      throw new NotFoundException('Producto no encontrado');
    }
    return producto;
  }

  crearProducto(dto: CrearProductoDto) {
    return this.productos.save(this.productos.create(dto));
  }

  async actualizarProducto(id: string, dto: ActualizarProductoDto) {
    await this.obtenerProducto(id);
    await this.productos.update(id, dto);
    return this.obtenerProducto(id);
  }

  async eliminarProducto(id: string) {
    await this.obtenerProducto(id);
    await this.productos.softDelete(id);
    return { mensaje: 'Producto eliminado' };
  }
}
