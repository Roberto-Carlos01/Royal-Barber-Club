import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { EntityManager, Repository } from 'typeorm';
import { Cliente } from './entidades/cliente.entidad';
import { MovimientoPuntos } from './entidades/movimiento-puntos.entidad';
import { ConfiguracionNegocioServicio } from '../configuracion-negocio/configuracion-negocio.servicio';
import { TipoMovimientoPuntos } from '../../comun/enumeraciones/finanzas.enum';
import { redondear } from '../../comun/utilidades/monto';
import { ZONA_HORARIA } from '../../comun/utilidades/fechas';

@Injectable()
export class FidelidadServicio {
  constructor(
    @InjectRepository(Cliente)
    private readonly clientes: Repository<Cliente>,
    @InjectRepository(MovimientoPuntos)
    private readonly movimientos: Repository<MovimientoPuntos>,
    private readonly configuracion: ConfiguracionNegocioServicio,
  ) {}

  calcularPuntos(monto: number) {
    const bolivianosPorPunto = this.configuracion.obtenerNumero('bolivianosPorPunto');
    return bolivianosPorPunto > 0 ? Math.floor(monto / bolivianosPorPunto) : 0;
  }

  valorEnBolivianos(puntos: number) {
    return redondear(puntos * this.configuracion.obtenerNumero('valorPuntoBolivianos'));
  }

  async acumular(gestor: EntityManager, clienteId: string, monto: number, atencionId: string) {
    const puntos = this.calcularPuntos(monto);
    if (puntos <= 0) {
      return 0;
    }
    await gestor.getRepository(Cliente).increment({ id: clienteId }, 'puntos', puntos);
    await gestor.getRepository(MovimientoPuntos).save(
      gestor.getRepository(MovimientoPuntos).create({
        clienteId,
        tipo: TipoMovimientoPuntos.ACUMULACION,
        puntos,
        atencionId,
        descripcion: `Puntos por consumo de Bs ${monto.toFixed(2)}`,
      }),
    );
    return puntos;
  }

  async canjear(gestor: EntityManager, clienteId: string, puntos: number, descripcion: string, atencionId: string | null = null) {
    const cliente = await gestor.getRepository(Cliente).findOne({ where: { id: clienteId }, lock: { mode: 'pessimistic_write' } });
    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado');
    }
    if (cliente.puntos < puntos) {
      throw new BadRequestException(`El cliente solo tiene ${cliente.puntos} puntos disponibles`);
    }
    cliente.puntos -= puntos;
    await gestor.getRepository(Cliente).save(cliente);
    await gestor.getRepository(MovimientoPuntos).save(
      gestor.getRepository(MovimientoPuntos).create({
        clienteId,
        tipo: TipoMovimientoPuntos.CANJE,
        puntos: -puntos,
        atencionId,
        descripcion,
      }),
    );
    return this.valorEnBolivianos(puntos);
  }

  async estadoCuenta(clienteId: string) {
    const cliente = await this.clientes.findOne({ where: { id: clienteId } });
    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado');
    }
    const movimientos = await this.movimientos.find({ where: { clienteId }, order: { creadoEn: 'DESC' }, take: 100 });
    return {
      saldo: cliente.puntos,
      equivalenteBolivianos: this.valorEnBolivianos(cliente.puntos),
      esFrecuente: cliente.esFrecuente,
      bolivianosPorPunto: this.configuracion.obtenerNumero('bolivianosPorPunto'),
      valorPuntoBolivianos: this.configuracion.obtenerNumero('valorPuntoBolivianos'),
      movimientos,
    };
  }

  @Cron('0 3 * * 1', { timeZone: ZONA_HORARIA })
  async actualizarClientesFrecuentes() {
    const visitasMinimas = this.configuracion.obtenerNumero('visitasClienteFrecuente');
    await this.clientes.manager.query(
      `UPDATE clientes c SET es_frecuente = COALESCE(v.visitas, 0) >= $1
       FROM clientes base
       LEFT JOIN (
         SELECT cliente_id, COUNT(*) AS visitas FROM atenciones
         WHERE inicio >= NOW() - INTERVAL '90 days' AND eliminado_en IS NULL AND cliente_id IS NOT NULL
         GROUP BY cliente_id
       ) v ON v.cliente_id = base.id
       WHERE c.id = base.id`,
      [visitasMinimas],
    );
  }
}
