import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Marca } from './entidades/marca.entidad';
import { SeminarioMarca } from './entidades/seminario-marca.entidad';
import { Producto } from './entidades/producto.entidad';
import { StockSucursal } from './entidades/stock-sucursal.entidad';
import { LoteProducto } from './entidades/lote-producto.entidad';
import { MovimientoInventario } from './entidades/movimiento-inventario.entidad';
import { MarcasProductosServicio } from './marcas-productos.servicio';
import { InventarioServicio } from './inventario.servicio';
import { MarcasControlador } from './marcas.controlador';
import { ProductosControlador } from './productos.controlador';
import { InventarioControlador } from './inventario.controlador';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Marca, SeminarioMarca, Producto, StockSucursal, LoteProducto, MovimientoInventario])],
  controllers: [MarcasControlador, ProductosControlador, InventarioControlador],
  providers: [MarcasProductosServicio, InventarioServicio],
  exports: [InventarioServicio],
})
export class InventarioModule {}
