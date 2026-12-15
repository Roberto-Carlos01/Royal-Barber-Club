import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Venta } from './entidades/venta.entidad';
import { DetalleVenta } from './entidades/detalle-venta.entidad';
import { Producto } from '../inventario/entidades/producto.entidad';
import { CrearVentaDto, FiltroVentasDto, ItemVentaDto } from './dto/venta.dto';
import { InventarioServicio } from '../inventario/inventario.servicio';
import { PagosServicio } from '../pagos/pagos.servicio';
import { ComisionesServicio } from '../comisiones/comisiones.servicio';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { MetodoPago, TipoMovimientoInventario, TipoPago } from '../../comun/enumeraciones/finanzas.enum';
import { resolverSucursal, verificarAccesoSucursal } from '../../comun/utilidades/alcance-sucursal';
import { finDelDia, inicioDelDia } from '../../comun/utilidades/fechas';
import { redondear } from '../../comun/utilidades/monto';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';

export interface DatosVenta {
  sucursalId: string;
  clienteId?: string | null;
  vendedorId?: string | null;
  atencionId?: string | null;
  productos: ItemVentaDto[];
  metodo: MetodoPago;
  usuarioId: string;
  idLocal?: string | null;
}

@Injectable()
export class VentasServicio {
  constructor(
    @InjectRepository(Venta)
    private readonly ventas: Repository<Venta>,
    private readonly inventario: InventarioServicio,
    private readonly pagos: PagosServicio,
    private readonly comisiones: ComisionesServicio,
    private readonly fuenteDatos: DataSource,
  ) {}

  async crear(dto: CrearVentaDto, usuario: UsuarioSesion) {
    verificarAccesoSucursal(usuario, dto.sucursalId);
    if (dto.idLocal) {
      const existente = await this.ventas.findOne({ where: { idLocal: dto.idLocal } });
      if (existente) {
        return this.obtener(existente.id);
      }
    }
    const venta = await this.fuenteDatos.transaction((gestor) =>
      this.registrar(gestor, {
        sucursalId: dto.sucursalId,
        clienteId: dto.clienteId ?? null,
        vendedorId: usuario.empleadoId ?? null,
        productos: dto.productos,
        metodo: dto.metodo,
        usuarioId: usuario.id,
        idLocal: dto.idLocal ?? null,
      }),
    );
    return this.obtener(venta.id);
  }

  async registrar(gestor: EntityManager, datos: DatosVenta) {
    const ids = datos.productos.map((item) => item.productoId);
    const productos = await gestor.getRepository(Producto).find({ where: { id: In(ids), activo: true } });
    const detalles = datos.productos.map((item) => {
      const producto = productos.find((registro) => registro.id === item.productoId);
      if (!producto) {
        throw new BadRequestException('Uno de los productos no está disponible');
      }
      return gestor.getRepository(DetalleVenta).create({
        productoId: producto.id,
        cantidad: item.cantidad,
        precioUnitario: producto.precioVenta,
        subtotal: redondear(producto.precioVenta * item.cantidad),
      });
    });
    const total = redondear(detalles.reduce((suma, detalle) => suma + detalle.subtotal, 0));
    const venta = await gestor.getRepository(Venta).save(
      gestor.getRepository(Venta).create({
        sucursalId: datos.sucursalId,
        clienteId: datos.clienteId ?? null,
        vendedorId: datos.vendedorId ?? null,
        atencionId: datos.atencionId ?? null,
        metodo: datos.metodo,
        total,
        idLocal: datos.idLocal ?? null,
        detalles,
      }),
    );
    for (const detalle of detalles) {
      await this.inventario.registrarMovimiento(gestor, {
        productoId: detalle.productoId,
        sucursalId: datos.sucursalId,
        tipo: TipoMovimientoInventario.SALIDA,
        cantidad: -detalle.cantidad,
        motivo: 'Venta de producto',
        referencia: venta.id.slice(0, 8),
        usuarioId: datos.usuarioId,
      });
    }
    const pago = await this.pagos.registrarPagoDirecto(gestor, {
      tipo: TipoPago.VENTA,
      metodo: datos.metodo,
      monto: total,
      sucursalId: datos.sucursalId,
      concepto: `Venta de productos ${venta.id.slice(0, 8)}`,
      usuarioId: datos.usuarioId,
      ventaId: venta.id,
    });
    await gestor.getRepository(Venta).update(venta.id, { cajaId: pago.cajaId });
    if (datos.vendedorId) {
      await this.comisiones.registrarPorVenta(gestor, {
        empleadoId: datos.vendedorId,
        sucursalId: datos.sucursalId,
        ventaId: venta.id,
        total,
      });
    }
    return venta;
  }

  async listar(filtro: FiltroVentasDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.ventas
      .createQueryBuilder('venta')
      .leftJoinAndSelect('venta.detalles', 'detalle')
      .leftJoinAndSelect('detalle.producto', 'producto')
      .leftJoinAndSelect('venta.cliente', 'cliente')
      .leftJoinAndSelect('venta.vendedor', 'vendedor')
      .leftJoinAndSelect('venta.sucursal', 'sucursal')
      .orderBy('venta.creadoEn', 'DESC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('venta.sucursalId = :sucursalId', { sucursalId });
    }
    const vendedorId = usuario.rol === Rol.BARBERO ? usuario.empleadoId : filtro.vendedorId;
    if (vendedorId) {
      consulta.andWhere('venta.vendedorId = :vendedorId', { vendedorId });
    }
    if (filtro.desde) {
      consulta.andWhere('venta.creadoEn >= :desde', { desde: inicioDelDia(filtro.desde) });
    }
    if (filtro.hasta) {
      consulta.andWhere('venta.creadoEn <= :hasta', { hasta: finDelDia(filtro.hasta) });
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async obtener(id: string) {
    const venta = await this.ventas.findOne({
      where: { id },
      relations: { detalles: { producto: true }, cliente: true, vendedor: true, sucursal: true },
    });
    if (!venta) {
      throw new NotFoundException('Venta no encontrada');
    }
    return venta;
  }
}
