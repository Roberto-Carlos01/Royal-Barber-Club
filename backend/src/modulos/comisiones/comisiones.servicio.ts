import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Comision } from './entidades/comision.entidad';
import { LiquidacionComision } from './entidades/liquidacion-comision.entidad';
import { ConfiguracionNegocioServicio } from '../configuracion-negocio/configuracion-negocio.servicio';
import { EmpleadosServicio } from '../empleados/empleados.servicio';
import { CrearLiquidacionDto, FiltroComisionesDto } from './dto/comision.dto';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { resolverSucursal } from '../../comun/utilidades/alcance-sucursal';
import { finDelDia, inicioDelDia } from '../../comun/utilidades/fechas';
import { calcularPorcentaje, redondear } from '../../comun/utilidades/monto';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';
import { ItemComisionable, calcularComision } from './calculo-comision';

export interface ItemComisionAtencion extends ItemComisionable {
  nombre: string;
}

@Injectable()
export class ComisionesServicio {
  constructor(
    @InjectRepository(Comision)
    private readonly comisiones: Repository<Comision>,
    @InjectRepository(LiquidacionComision)
    private readonly liquidaciones: Repository<LiquidacionComision>,
    private readonly configuracion: ConfiguracionNegocioServicio,
    private readonly empleados: EmpleadosServicio,
    private readonly fuenteDatos: DataSource,
  ) {}

  reglas() {
    return {
      comisionGeneral: this.configuracion.obtenerNumero('comisionGeneral'),
      comisionConProductos: this.configuracion.obtenerNumero('comisionConProductos'),
    };
  }

  async registrarPorAtencion(
    gestor: EntityManager,
    datos: { empleadoId: string; sucursalId: string; atencionId: string; items: ItemComisionAtencion[] },
  ) {
    const reglas = this.reglas();
    const repositorio = gestor.getRepository(Comision);
    await repositorio.delete({ atencionId: datos.atencionId });
    const registros = datos.items.map((item) => {
      const { porcentaje, monto } = calcularComision(item, reglas);
      return repositorio.create({
        empleadoId: datos.empleadoId,
        sucursalId: datos.sucursalId,
        atencionId: datos.atencionId,
        concepto: item.nombre,
        montoBase: item.precioUnitario,
        porcentaje,
        monto,
      });
    });
    await repositorio.save(registros);
    return redondear(registros.reduce((suma, registro) => suma + registro.monto, 0));
  }

  async registrarPorVenta(gestor: EntityManager, datos: { empleadoId: string; sucursalId: string; ventaId: string; total: number }) {
    const porcentaje = this.configuracion.obtenerNumero('comisionVentaProductos');
    if (porcentaje <= 0) {
      return 0;
    }
    const repositorio = gestor.getRepository(Comision);
    const comision = await repositorio.save(
      repositorio.create({
        empleadoId: datos.empleadoId,
        sucursalId: datos.sucursalId,
        ventaId: datos.ventaId,
        concepto: 'Venta de productos',
        montoBase: datos.total,
        porcentaje,
        monto: calcularPorcentaje(datos.total, porcentaje),
      }),
    );
    return comision.monto;
  }

  async listar(filtro: FiltroComisionesDto, usuario: UsuarioSesion) {
    const consulta = this.consultaFiltrada(filtro, usuario)
      .leftJoinAndSelect('comision.empleado', 'empleado')
      .orderBy('comision.creadoEn', 'DESC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    const [datos, total] = await consulta.getManyAndCount();
    const totales = await this.consultaFiltrada(filtro, usuario)
      .select('COALESCE(SUM(comision.monto), 0)', 'total')
      .addSelect('COALESCE(SUM(comision.montoBase), 0)', 'totalBase')
      .getRawOne<{ total: string; totalBase: string }>();
    return {
      ...paginar(datos, total, filtro.pagina, filtro.limite),
      totalComisiones: Number(totales?.total ?? 0),
      totalGenerado: Number(totales?.totalBase ?? 0),
    };
  }

  async resumenPorEmpleado(filtro: FiltroComisionesDto, usuario: UsuarioSesion) {
    const filas = await this.consultaFiltrada(filtro, usuario)
      .innerJoin('comision.empleado', 'empleado')
      .select('empleado.id', 'empleadoId')
      .addSelect('empleado.nombreCompleto', 'nombre')
      .addSelect('COUNT(comision.id)', 'cantidad')
      .addSelect('SUM(comision.montoBase)', 'generado')
      .addSelect('SUM(comision.monto)', 'comision')
      .addSelect('SUM(CASE WHEN comision.liquidacionId IS NULL THEN comision.monto ELSE 0 END)', 'pendiente')
      .groupBy('empleado.id')
      .addGroupBy('empleado.nombreCompleto')
      .orderBy('comision', 'DESC')
      .getRawMany<Record<string, string>>();
    return filas.map((fila) => ({
      empleadoId: fila.empleadoId,
      nombre: fila.nombre,
      cantidad: Number(fila.cantidad),
      generado: Number(fila.generado),
      comision: Number(fila.comision),
      pendiente: Number(fila.pendiente),
    }));
  }

  async crearLiquidacion(dto: CrearLiquidacionDto, usuario: UsuarioSesion) {
    await this.empleados.obtener(dto.empleadoId, usuario);
    if (dto.periodoInicio > dto.periodoFin) {
      throw new BadRequestException('El periodo es inválido');
    }
    return this.fuenteDatos.transaction(async (gestor) => {
      const pendientes = await gestor
        .getRepository(Comision)
        .createQueryBuilder('comision')
        .where('comision.empleadoId = :empleadoId', { empleadoId: dto.empleadoId })
        .andWhere('comision.liquidacionId IS NULL')
        .andWhere('comision.creadoEn BETWEEN :desde AND :hasta', {
          desde: inicioDelDia(dto.periodoInicio),
          hasta: finDelDia(dto.periodoFin),
        })
        .getMany();
      if (pendientes.length === 0) {
        throw new BadRequestException('No hay comisiones pendientes en el periodo');
      }
      const repositorio = gestor.getRepository(LiquidacionComision);
      const liquidacion = await repositorio.save(
        repositorio.create({
          empleadoId: dto.empleadoId,
          periodoInicio: dto.periodoInicio,
          periodoFin: dto.periodoFin,
          total: redondear(pendientes.reduce((suma, comision) => suma + comision.monto, 0)),
        }),
      );
      await gestor
        .getRepository(Comision)
        .createQueryBuilder()
        .update()
        .set({ liquidacionId: liquidacion.id })
        .whereInIds(pendientes.map((comision) => comision.id))
        .execute();
      return { ...liquidacion, cantidadComisiones: pendientes.length };
    });
  }

  async listarLiquidaciones(filtro: FiltroComisionesDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.liquidaciones
      .createQueryBuilder('liquidacion')
      .innerJoinAndSelect('liquidacion.empleado', 'empleado')
      .orderBy('liquidacion.creadoEn', 'DESC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('empleado.sucursalId = :sucursalId', { sucursalId });
    }
    const empleadoId = usuario.rol === Rol.BARBERO ? usuario.empleadoId : filtro.empleadoId;
    if (empleadoId) {
      consulta.andWhere('liquidacion.empleadoId = :empleadoId', { empleadoId });
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async pagarLiquidacion(id: string, usuario: UsuarioSesion) {
    const liquidacion = await this.liquidaciones.findOne({ where: { id } });
    if (!liquidacion) {
      throw new NotFoundException('Liquidación no encontrada');
    }
    await this.empleados.obtener(liquidacion.empleadoId, usuario);
    if (liquidacion.pagadaEn) {
      throw new BadRequestException('La liquidación ya fue pagada');
    }
    liquidacion.pagadaEn = new Date();
    return this.liquidaciones.save(liquidacion);
  }

  private consultaFiltrada(filtro: FiltroComisionesDto, usuario: UsuarioSesion) {
    const consulta = this.comisiones.createQueryBuilder('comision');
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    if (sucursalId) {
      consulta.andWhere('comision.sucursalId = :sucursalId', { sucursalId });
    }
    let empleadoId = filtro.empleadoId;
    if (usuario.rol === Rol.BARBERO) {
      if (empleadoId && empleadoId !== usuario.empleadoId) {
        throw new ForbiddenException('Solo puede consultar sus propias comisiones');
      }
      empleadoId = usuario.empleadoId ?? undefined;
    }
    if (empleadoId) {
      consulta.andWhere('comision.empleadoId = :empleadoId', { empleadoId });
    }
    if (filtro.soloPendientes) {
      consulta.andWhere('comision.liquidacionId IS NULL');
    }
    if (filtro.desde) {
      consulta.andWhere('comision.creadoEn >= :desde', { desde: inicioDelDia(filtro.desde) });
    }
    if (filtro.hasta) {
      consulta.andWhere('comision.creadoEn <= :hasta', { hasta: finDelDia(filtro.hasta) });
    }
    return consulta;
  }
}
