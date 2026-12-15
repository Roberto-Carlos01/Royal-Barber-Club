import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Caja } from './entidades/caja.entidad';
import { MovimientoCaja } from './entidades/movimiento-caja.entidad';
import { AbrirCajaDto, CerrarCajaDto, CrearMovimientoCajaDto, FiltroCajasDto } from './dto/caja.dto';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { EstadoCaja, MetodoPago, TipoMovimientoCaja } from '../../comun/enumeraciones/finanzas.enum';
import { resolverSucursal, verificarAccesoSucursal } from '../../comun/utilidades/alcance-sucursal';
import { finDelDia, inicioDelDia } from '../../comun/utilidades/fechas';
import { redondear } from '../../comun/utilidades/monto';
import { calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';
import { resumirMovimientos } from './calculo-caja';

export interface DatosMovimiento {
  sucursalId: string;
  tipo: TipoMovimientoCaja;
  concepto: string;
  monto: number;
  metodo: MetodoPago;
  pagoId?: string | null;
  usuarioId?: string | null;
  idLocal?: string | null;
}

@Injectable()
export class CajasServicio {
  constructor(
    @InjectRepository(Caja)
    private readonly cajas: Repository<Caja>,
    @InjectRepository(MovimientoCaja)
    private readonly movimientos: Repository<MovimientoCaja>,
  ) {}

  async abrir(dto: AbrirCajaDto, usuario: UsuarioSesion) {
    verificarAccesoSucursal(usuario, dto.sucursalId);
    const abierta = await this.cajas.findOne({ where: { sucursalId: dto.sucursalId, estado: EstadoCaja.ABIERTA } });
    if (abierta) {
      throw new ConflictException('Ya existe una caja abierta en esta sucursal');
    }
    return this.cajas.save(
      this.cajas.create({
        sucursalId: dto.sucursalId,
        montoInicial: dto.montoInicial,
        apertura: new Date(),
        abiertaPorId: usuario.id,
      }),
    );
  }

  async actual(usuario: UsuarioSesion, sucursalSolicitada?: string) {
    const sucursalId = resolverSucursal(usuario, sucursalSolicitada);
    if (!sucursalId) {
      throw new BadRequestException('Debe indicar la sucursal');
    }
    const caja = await this.cajas.findOne({ where: { sucursalId, estado: EstadoCaja.ABIERTA } });
    return caja ? this.detalle(caja.id, usuario) : null;
  }

  async detalle(id: string, usuario: UsuarioSesion) {
    const caja = await this.cajas.findOne({ where: { id }, relations: { sucursal: true } });
    if (!caja) {
      throw new NotFoundException('Caja no encontrada');
    }
    verificarAccesoSucursal(usuario, caja.sucursalId);
    const movimientos = await this.movimientos.find({ where: { cajaId: id }, order: { creadoEn: 'DESC' } });
    return { ...caja, movimientos, resumen: resumirMovimientos(caja.montoInicial, movimientos) };
  }

  async crearMovimientoManual(cajaId: string, dto: CrearMovimientoCajaDto, usuario: UsuarioSesion) {
    const caja = await this.cajas.findOne({ where: { id: cajaId } });
    if (!caja) {
      throw new NotFoundException('Caja no encontrada');
    }
    verificarAccesoSucursal(usuario, caja.sucursalId);
    if (caja.estado !== EstadoCaja.ABIERTA) {
      throw new BadRequestException('La caja está cerrada');
    }
    if (dto.idLocal) {
      const existente = await this.movimientos.findOne({ where: { idLocal: dto.idLocal } });
      if (existente) {
        return existente;
      }
    }
    return this.movimientos.save(
      this.movimientos.create({ ...dto, cajaId, usuarioId: usuario.id, idLocal: dto.idLocal ?? null }),
    );
  }

  async registrarMovimiento(gestor: EntityManager, datos: DatosMovimiento, exigirCaja = true) {
    const caja = await gestor
      .getRepository(Caja)
      .findOne({ where: { sucursalId: datos.sucursalId, estado: EstadoCaja.ABIERTA } });
    if (!caja) {
      if (exigirCaja) {
        throw new BadRequestException('No hay una caja abierta en la sucursal. Abra la caja para registrar cobros.');
      }
      return null;
    }
    const repositorio = gestor.getRepository(MovimientoCaja);
    await repositorio.save(
      repositorio.create({
        cajaId: caja.id,
        tipo: datos.tipo,
        concepto: datos.concepto.slice(0, 200),
        monto: redondear(datos.monto),
        metodo: datos.metodo,
        pagoId: datos.pagoId ?? null,
        usuarioId: datos.usuarioId ?? null,
        idLocal: datos.idLocal ?? null,
      }),
    );
    return caja;
  }

  async cerrar(id: string, dto: CerrarCajaDto, usuario: UsuarioSesion) {
    const caja = await this.cajas.findOne({ where: { id } });
    if (!caja) {
      throw new NotFoundException('Caja no encontrada');
    }
    verificarAccesoSucursal(usuario, caja.sucursalId);
    if (caja.estado === EstadoCaja.CERRADA) {
      throw new BadRequestException('La caja ya fue cerrada');
    }
    const movimientos = await this.movimientos.find({ where: { cajaId: id } });
    const resumen = resumirMovimientos(caja.montoInicial, movimientos);
    caja.montoEsperado = resumen.montoEsperadoEfectivo;
    caja.montoContado = redondear(dto.montoContado);
    caja.diferencia = redondear(dto.montoContado - resumen.montoEsperadoEfectivo);
    caja.cierre = new Date();
    caja.cerradaPorId = usuario.id;
    caja.estado = EstadoCaja.CERRADA;
    caja.observaciones = dto.observaciones ?? null;
    await this.cajas.save(caja);
    return {
      id: caja.id,
      montoInicial: caja.montoInicial,
      montoEsperado: caja.montoEsperado,
      montoContado: caja.montoContado,
      diferencia: caja.diferencia,
      totalesPorMetodo: { EFECTIVO: resumen.ingresosEfectivo, QR: resumen.ingresosQr },
      resumen,
    };
  }

  async listar(filtro: FiltroCajasDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.cajas
      .createQueryBuilder('caja')
      .leftJoinAndSelect('caja.sucursal', 'sucursal')
      .orderBy('caja.apertura', 'DESC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (sucursalId) {
      consulta.andWhere('caja.sucursalId = :sucursalId', { sucursalId });
    }
    if (filtro.desde) {
      consulta.andWhere('caja.apertura >= :desde', { desde: inicioDelDia(filtro.desde) });
    }
    if (filtro.hasta) {
      consulta.andWhere('caja.apertura <= :hasta', { hasta: finDelDia(filtro.hasta) });
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async resumenPeriodo(filtro: FiltroCajasDto, usuario: UsuarioSesion) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const consulta = this.movimientos
      .createQueryBuilder('movimiento')
      .innerJoin('movimiento.caja', 'caja')
      .select('caja.sucursalId', 'sucursalId')
      .addSelect('movimiento.tipo', 'tipo')
      .addSelect('movimiento.metodo', 'metodo')
      .addSelect('SUM(movimiento.monto)', 'total')
      .groupBy('caja.sucursalId')
      .addGroupBy('movimiento.tipo')
      .addGroupBy('movimiento.metodo');
    if (sucursalId) {
      consulta.andWhere('caja.sucursalId = :sucursalId', { sucursalId });
    }
    if (filtro.desde) {
      consulta.andWhere('movimiento.creadoEn >= :desde', { desde: inicioDelDia(filtro.desde) });
    }
    if (filtro.hasta) {
      consulta.andWhere('movimiento.creadoEn <= :hasta', { hasta: finDelDia(filtro.hasta) });
    }
    const filas = await consulta.getRawMany<{ sucursalId: string; tipo: string; metodo: string; total: string }>();
    return filas.map((fila) => ({ ...fila, total: Number(fila.total) }));
  }
}
