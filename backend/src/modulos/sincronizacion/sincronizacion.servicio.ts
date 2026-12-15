import { BadRequestException, HttpException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Repository } from 'typeorm';
import { Atencion } from '../atenciones/entidades/atencion.entidad';
import { Venta } from '../ventas/entidades/venta.entidad';
import { MovimientoCaja } from '../cajas/entidades/movimiento-caja.entidad';
import { AtencionesServicio } from '../atenciones/atenciones.servicio';
import { VentasServicio } from '../ventas/ventas.servicio';
import { CajasServicio } from '../cajas/cajas.servicio';
import { CobrarAtencionDto, CrearAtencionDto } from '../atenciones/dto/atencion.dto';
import { CrearVentaDto } from '../ventas/dto/venta.dto';
import { CrearMovimientoCajaDto } from '../cajas/dto/caja.dto';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { EstadoAtencion } from '../../comun/enumeraciones/agenda.enum';
import { OperacionSincronizacionDto, ResultadoOperacion } from './dto/sincronizacion.dto';

@Injectable()
export class SincronizacionServicio {
  constructor(
    @InjectRepository(Atencion)
    private readonly atenciones: Repository<Atencion>,
    @InjectRepository(Venta)
    private readonly ventas: Repository<Venta>,
    @InjectRepository(MovimientoCaja)
    private readonly movimientos: Repository<MovimientoCaja>,
    private readonly atencionesServicio: AtencionesServicio,
    private readonly ventasServicio: VentasServicio,
    private readonly cajas: CajasServicio,
  ) {}

  async procesarLote(operaciones: OperacionSincronizacionDto[], usuario: UsuarioSesion) {
    const resultados: ResultadoOperacion[] = [];
    const ordenadas = [...operaciones].sort((a, b) => (a.creadoEn ?? '').localeCompare(b.creadoEn ?? ''));
    for (const operacion of ordenadas) {
      try {
        resultados.push(await this.procesar(operacion, usuario));
      } catch (error) {
        const mensaje = error instanceof HttpException ? error.message : 'Error inesperado al sincronizar';
        resultados.push({ idLocal: operacion.idLocal, estado: 'ERROR', error: mensaje });
      }
    }
    return {
      procesadas: resultados.length,
      exitosas: resultados.filter((resultado) => resultado.estado !== 'ERROR').length,
      resultados,
    };
  }

  private async procesar(operacion: OperacionSincronizacionDto, usuario: UsuarioSesion): Promise<ResultadoOperacion> {
    if (operacion.tipo === 'ATENCION') {
      return this.procesarAtencion(operacion, usuario);
    }
    if (operacion.tipo === 'VENTA') {
      const existente = await this.ventas.findOne({ where: { idLocal: operacion.idLocal } });
      if (existente) {
        return { idLocal: operacion.idLocal, estado: 'DUPLICADO', idServidor: existente.id };
      }
      const dto = await this.validar(CrearVentaDto, { ...operacion.datos, idLocal: operacion.idLocal });
      const venta = await this.ventasServicio.crear(dto, usuario);
      return { idLocal: operacion.idLocal, estado: 'OK', idServidor: venta.id };
    }
    const existente = await this.movimientos.findOne({ where: { idLocal: operacion.idLocal } });
    if (existente) {
      return { idLocal: operacion.idLocal, estado: 'DUPLICADO', idServidor: existente.id };
    }
    const sucursalId = String(operacion.datos.sucursalId ?? usuario.sucursalId ?? '');
    const caja = await this.cajas.actual(usuario, sucursalId || undefined);
    if (!caja) {
      throw new BadRequestException('No hay caja abierta para registrar el movimiento');
    }
    const { sucursalId: _omitido, ...datosMovimiento } = operacion.datos;
    const dto = await this.validar(CrearMovimientoCajaDto, { ...datosMovimiento, idLocal: operacion.idLocal });
    const movimiento = await this.cajas.crearMovimientoManual(caja.id, dto, usuario);
    return { idLocal: operacion.idLocal, estado: 'OK', idServidor: movimiento.id };
  }

  private async procesarAtencion(operacion: OperacionSincronizacionDto, usuario: UsuarioSesion): Promise<ResultadoOperacion> {
    const { cobro, ...datosAtencion } = operacion.datos as Record<string, unknown> & { cobro?: Record<string, unknown> };
    const existente = await this.atenciones.findOne({ where: { idLocal: operacion.idLocal } });
    let atencionId = existente?.id;
    if (!atencionId) {
      const dto = await this.validar(CrearAtencionDto, { ...datosAtencion, idLocal: operacion.idLocal });
      atencionId = (await this.atencionesServicio.crear(dto, usuario)).id;
    }
    const estadoActual = existente?.estado ?? EstadoAtencion.EN_CURSO;
    if (cobro && estadoActual !== EstadoAtencion.PAGADA) {
      const dtoCobro = await this.validar(CobrarAtencionDto, { ...cobro, idLocal: undefined });
      await this.atencionesServicio.cobrar(atencionId, dtoCobro, usuario);
      return { idLocal: operacion.idLocal, estado: 'OK', idServidor: atencionId };
    }
    return { idLocal: operacion.idLocal, estado: existente ? 'DUPLICADO' : 'OK', idServidor: atencionId };
  }

  private async validar<T extends object>(clase: new () => T, datos: Record<string, unknown>): Promise<T> {
    const instancia = plainToInstance(clase, datos);
    const errores = await validate(instancia, { whitelist: true, forbidNonWhitelisted: true });
    if (errores.length > 0) {
      const detalle = errores.flatMap((error) => Object.values(error.constraints ?? {})).join('; ');
      throw new BadRequestException(`Datos inválidos: ${detalle}`);
    }
    return instancia;
  }
}
