import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron } from '@nestjs/schedule';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { StockSucursal } from './entidades/stock-sucursal.entidad';
import { LoteProducto } from './entidades/lote-producto.entidad';
import { MovimientoInventario } from './entidades/movimiento-inventario.entidad';
import { Producto } from './entidades/producto.entidad';
import {
  ActualizarStockMinimoDto,
  ConsultaVencimientoDto,
  CrearMovimientoInventarioDto,
  FiltroMovimientosDto,
  FiltroStockDto,
} from './dto/inventario.dto';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { TipoMovimientoInventario } from '../../comun/enumeraciones/finanzas.enum';
import { resolverSucursal, verificarAccesoSucursal } from '../../comun/utilidades/alcance-sucursal';
import { ahoraLocal, finDelDia, inicioDelDia, ZONA_HORARIA } from '../../comun/utilidades/fechas';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';
import { EVENTOS, EventoStockBajo } from '../../comun/eventos/eventos-dominio';

export interface DatosMovimientoInventario {
  productoId: string;
  sucursalId: string;
  tipo: TipoMovimientoInventario;
  cantidad: number;
  motivo: string;
  referencia?: string | null;
  usuarioId?: string | null;
  fechaVencimiento?: string | null;
}

@Injectable()
export class InventarioServicio {
  constructor(
    @InjectRepository(StockSucursal)
    private readonly stock: Repository<StockSucursal>,
    @InjectRepository(LoteProducto)
    private readonly lotes: Repository<LoteProducto>,
    @InjectRepository(MovimientoInventario)
    private readonly movimientos: Repository<MovimientoInventario>,
    private readonly eventos: EventEmitter2,
    private readonly fuenteDatos: DataSource,
  ) {}

  async listarStock(filtro: FiltroStockDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.fuenteDatos
      .getRepository(Producto)
      .createQueryBuilder('producto')
      .leftJoinAndSelect('producto.marca', 'marca')
      .leftJoinAndMapMany(
        'producto.existencias',
        StockSucursal,
        'stock',
        sucursalId ? 'stock.productoId = producto.id AND stock.sucursalId = :sucursalId' : 'stock.productoId = producto.id',
        sucursalId ? { sucursalId } : {},
      )
      .leftJoinAndSelect('stock.sucursal', 'sucursal')
      .where('producto.activo = true')
      .orderBy('producto.nombre', 'ASC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (filtro.buscar) {
      consulta.andWhere('producto.nombre ILIKE :buscar', { buscar: `%${filtro.buscar}%` });
    }
    if (filtro.bajoStock) {
      consulta.andWhere('stock.cantidad <= stock.stockMinimo');
    }
    const [productos, total] = await consulta.getManyAndCount();
    const datos = productos.map((producto) => {
      const existencias = (producto as Producto & { existencias: StockSucursal[] }).existencias;
      return {
        producto: { id: producto.id, nombre: producto.nombre, codigo: producto.codigo, precioVenta: producto.precioVenta, costo: producto.costo, marca: producto.marca?.nombre ?? null },
        existencias: existencias.map((registro) => ({
          sucursalId: registro.sucursalId,
          sucursal: registro.sucursal?.nombre,
          cantidad: registro.cantidad,
          stockMinimo: registro.stockMinimo,
          bajoStock: registro.cantidad <= registro.stockMinimo,
        })),
        cantidadTotal: existencias.reduce((suma, registro) => suma + registro.cantidad, 0),
      };
    });
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async actualizarStockMinimo(productoId: string, dto: ActualizarStockMinimoDto, usuario: UsuarioSesion) {
    verificarAccesoSucursal(usuario, dto.sucursalId);
    const registro = await this.obtenerOCrearStock(this.fuenteDatos.manager, productoId, dto.sucursalId);
    registro.stockMinimo = dto.stockMinimo;
    return this.stock.save(registro);
  }

  async crearMovimiento(dto: CrearMovimientoInventarioDto, usuario: UsuarioSesion) {
    verificarAccesoSucursal(usuario, dto.sucursalId);
    if (dto.tipo === TipoMovimientoInventario.TRANSFERENCIA) {
      const destino = dto.sucursalDestinoId;
      if (!destino || destino === dto.sucursalId) {
        throw new BadRequestException('Debe indicar una sucursal destino distinta a la de origen');
      }
      return this.fuenteDatos.transaction(async (gestor) => {
        const salida = await this.registrarMovimiento(gestor, {
          productoId: dto.productoId,
          sucursalId: dto.sucursalId,
          tipo: TipoMovimientoInventario.TRANSFERENCIA,
          cantidad: -dto.cantidad,
          motivo: dto.motivo,
          referencia: `A:${destino.slice(0, 8)}`,
          usuarioId: usuario.id,
        });
        const entrada = await this.registrarMovimiento(gestor, {
          productoId: dto.productoId,
          sucursalId: destino,
          tipo: TipoMovimientoInventario.TRANSFERENCIA,
          cantidad: dto.cantidad,
          motivo: dto.motivo,
          referencia: `DE:${dto.sucursalId.slice(0, 8)}`,
          usuarioId: usuario.id,
          fechaVencimiento: dto.fechaVencimiento ?? null,
        });
        return { salida, entrada };
      });
    }
    return this.fuenteDatos.transaction(async (gestor) => {
      let cantidad = dto.cantidad;
      if (dto.tipo === TipoMovimientoInventario.SALIDA) {
        cantidad = -dto.cantidad;
      }
      if (dto.tipo === TipoMovimientoInventario.AJUSTE) {
        const actual = await this.obtenerOCrearStock(gestor, dto.productoId, dto.sucursalId);
        cantidad = dto.cantidad - actual.cantidad;
      }
      return this.registrarMovimiento(gestor, {
        productoId: dto.productoId,
        sucursalId: dto.sucursalId,
        tipo: dto.tipo,
        cantidad,
        motivo: dto.motivo,
        usuarioId: usuario.id,
        fechaVencimiento: dto.fechaVencimiento ?? null,
      });
    });
  }

  async registrarMovimiento(gestor: EntityManager, datos: DatosMovimientoInventario) {
    const producto = await gestor.getRepository(Producto).findOne({ where: { id: datos.productoId } });
    if (!producto) {
      throw new BadRequestException('Producto no encontrado');
    }
    const registro = await this.obtenerOCrearStock(gestor, datos.productoId, datos.sucursalId, true);
    const nuevoSaldo = registro.cantidad + datos.cantidad;
    if (nuevoSaldo < 0) {
      throw new BadRequestException(`Stock insuficiente de ${producto.nombre}: disponible ${registro.cantidad}`);
    }
    registro.cantidad = nuevoSaldo;
    await gestor.getRepository(StockSucursal).save(registro);
    if (datos.cantidad > 0 && datos.fechaVencimiento) {
      await gestor.getRepository(LoteProducto).save(
        gestor.getRepository(LoteProducto).create({
          productoId: datos.productoId,
          sucursalId: datos.sucursalId,
          cantidad: datos.cantidad,
          fechaVencimiento: datos.fechaVencimiento,
        }),
      );
    }
    if (datos.cantidad < 0) {
      await this.consumirLotes(gestor, datos.productoId, datos.sucursalId, -datos.cantidad);
    }
    const movimiento = await gestor.getRepository(MovimientoInventario).save(
      gestor.getRepository(MovimientoInventario).create({
        productoId: datos.productoId,
        sucursalId: datos.sucursalId,
        tipo: datos.tipo,
        cantidad: datos.cantidad,
        saldoResultante: nuevoSaldo,
        motivo: datos.motivo.slice(0, 200),
        referencia: datos.referencia ?? null,
        usuarioId: datos.usuarioId ?? null,
      }),
    );
    if (datos.cantidad < 0 && nuevoSaldo <= registro.stockMinimo) {
      const evento: EventoStockBajo = {
        productoId: producto.id,
        sucursalId: datos.sucursalId,
        nombreProducto: producto.nombre,
        cantidad: nuevoSaldo,
        stockMinimo: registro.stockMinimo,
      };
      this.eventos.emit(EVENTOS.STOCK_BAJO, evento);
    }
    return movimiento;
  }

  async listarMovimientos(filtro: FiltroMovimientosDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.movimientos
      .createQueryBuilder('movimiento')
      .innerJoinAndSelect('movimiento.producto', 'producto')
      .innerJoinAndSelect('movimiento.sucursal', 'sucursal')
      .orderBy('movimiento.creadoEn', 'DESC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('movimiento.sucursalId = :sucursalId', { sucursalId });
    }
    if (filtro.productoId) {
      consulta.andWhere('movimiento.productoId = :productoId', { productoId: filtro.productoId });
    }
    if (filtro.tipo) {
      consulta.andWhere('movimiento.tipo = :tipo', { tipo: filtro.tipo });
    }
    if (filtro.desde) {
      consulta.andWhere('movimiento.creadoEn >= :desde', { desde: inicioDelDia(filtro.desde) });
    }
    if (filtro.hasta) {
      consulta.andWhere('movimiento.creadoEn <= :hasta', { hasta: finDelDia(filtro.hasta) });
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async porVencer(consulta: ConsultaVencimientoDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, consulta.sucursalId);
    const limite = ahoraLocal().add(consulta.dias, 'day').format('YYYY-MM-DD');
    const hoy = ahoraLocal().format('YYYY-MM-DD');
    const qb = this.lotes
      .createQueryBuilder('lote')
      .innerJoinAndSelect('lote.producto', 'producto')
      .innerJoinAndSelect('lote.sucursal', 'sucursal')
      .where('lote.cantidad > 0')
      .andWhere('lote.fechaVencimiento <= :limite', { limite })
      .orderBy('lote.fechaVencimiento', 'ASC');
    if (sucursalId) {
      qb.andWhere('lote.sucursalId = :sucursalId', { sucursalId });
    }
    const lotes = await qb.getMany();
    return lotes.map((lote) => ({ ...lote, vencido: lote.fechaVencimiento < hoy }));
  }

  @Cron('0 7 * * *', { timeZone: ZONA_HORARIA })
  async revisarAlertasDiarias() {
    const bajos = await this.stock
      .createQueryBuilder('stock')
      .innerJoinAndSelect('stock.producto', 'producto')
      .where('stock.cantidad <= stock.stockMinimo')
      .andWhere('producto.activo = true')
      .getMany();
    for (const registro of bajos) {
      this.eventos.emit(EVENTOS.STOCK_BAJO, {
        productoId: registro.productoId,
        sucursalId: registro.sucursalId,
        nombreProducto: registro.producto.nombre,
        cantidad: registro.cantidad,
        stockMinimo: registro.stockMinimo,
      });
    }
  }

  private async obtenerOCrearStock(gestor: EntityManager, productoId: string, sucursalId: string, bloquear = false) {
    const repositorio = gestor.getRepository(StockSucursal);
    await repositorio
      .createQueryBuilder()
      .insert()
      .values({ productoId, sucursalId, cantidad: 0 })
      .orIgnore()
      .execute();
    const registro = await repositorio.findOne({
      where: { productoId, sucursalId },
      ...(bloquear ? { lock: { mode: 'pessimistic_write' as const } } : {}),
    });
    return registro as StockSucursal;
  }

  private async consumirLotes(gestor: EntityManager, productoId: string, sucursalId: string, cantidad: number) {
    const lotes = await gestor.getRepository(LoteProducto).find({
      where: { productoId, sucursalId },
      order: { fechaVencimiento: 'ASC' },
    });
    let restante = cantidad;
    for (const lote of lotes) {
      if (restante <= 0) {
        break;
      }
      if (lote.cantidad <= 0) {
        continue;
      }
      const consumido = Math.min(lote.cantidad, restante);
      lote.cantidad -= consumido;
      restante -= consumido;
      await gestor.getRepository(LoteProducto).save(lote);
    }
  }
}
