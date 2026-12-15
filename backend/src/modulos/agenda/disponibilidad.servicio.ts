import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, LessThan, MoreThan, Not, Repository } from 'typeorm';
import { Cita } from '../citas/entidades/cita.entidad';
import { BloqueoHorario } from './entidades/bloqueo-horario.entidad';
import { Empleado } from '../empleados/entidades/empleado.entidad';
import { EmpleadosServicio } from '../empleados/empleados.servicio';
import { AusenciasServicio } from '../empleados/ausencias.servicio';
import { SucursalesServicio } from '../sucursales/sucursales.servicio';
import { ConfiguracionNegocioServicio } from '../configuracion-negocio/configuracion-negocio.servicio';
import { EstadoCita } from '../../comun/enumeraciones/agenda.enum';
import { TipoHorario } from '../../comun/enumeraciones/empleado.enum';
import { combinarFechaHora, dayjs, fechaLocal, finDelDia, horaAMinutos, inicioDelDia, minutosAHora, ZONA_HORARIA } from '../../comun/utilidades/fechas';
import { Intervalo, cabeEnVentanas, calcularHorariosLibres, intersectar, seSolapan } from './calculo-horarios';

export interface DisponibilidadBarbero {
  barberoId: string;
  nombreBarbero: string;
  fotoUrl: string | null;
  horarios: string[];
}

interface ContextoDia {
  fecha: string;
  ventanaSucursal: Intervalo | null;
}

const MINUTO = 60000;

@Injectable()
export class DisponibilidadServicio {
  constructor(
    @InjectRepository(Cita)
    private readonly citas: Repository<Cita>,
    @InjectRepository(BloqueoHorario)
    private readonly bloqueos: Repository<BloqueoHorario>,
    private readonly empleados: EmpleadosServicio,
    private readonly ausencias: AusenciasServicio,
    private readonly sucursales: SucursalesServicio,
    private readonly configuracion: ConfiguracionNegocioServicio,
  ) {}

  async calcular(
    sucursalId: string,
    fecha: string,
    duracionMinutos: number,
    barberoId?: string,
    excluirCitaId?: string,
  ): Promise<DisponibilidadBarbero[]> {
    const contexto = await this.contextoDia(sucursalId, fecha);
    if (!contexto.ventanaSucursal) {
      return [];
    }
    const barberos = (await this.empleados.listarBarberosActivos(sucursalId)).filter(
      (barbero) => !barberoId || barbero.id === barberoId,
    );
    const intervaloMs = this.configuracion.obtenerNumero('intervaloAgendaMinutos') * MINUTO;
    const resultado: DisponibilidadBarbero[] = [];
    for (const barbero of barberos) {
      const ventanas = await this.ventanasBarbero(barbero, contexto);
      if (ventanas.length === 0) {
        continue;
      }
      const ocupados = await this.ocupadosBarbero(barbero.id, sucursalId, fecha, excluirCitaId);
      const libres = calcularHorariosLibres({
        ventanas,
        ocupados,
        duracionMs: duracionMinutos * MINUTO,
        intervaloMs,
        inicioMinimo: Date.now(),
      });
      resultado.push({
        barberoId: barbero.id,
        nombreBarbero: barbero.nombreCompleto,
        fotoUrl: barbero.fotoUrl,
        horarios: libres.map((instante) => fechaLocal(new Date(instante)).format('HH:mm')),
      });
    }
    return resultado;
  }

  async verificarDisponible(
    barberoId: string,
    sucursalId: string,
    inicio: Date,
    duracionMinutos: number,
    excluirCitaId?: string,
  ) {
    const fecha = fechaLocal(inicio).format('YYYY-MM-DD');
    const contexto = await this.contextoDia(sucursalId, fecha);
    if (!contexto.ventanaSucursal) {
      throw new BadRequestException('La sucursal no atiende en la fecha seleccionada');
    }
    const barbero = (await this.empleados.listarBarberosActivos(sucursalId)).find((registro) => registro.id === barberoId);
    if (!barbero) {
      throw new BadRequestException('El barbero seleccionado no está disponible en esta sucursal');
    }
    const candidato = { inicio: inicio.getTime(), fin: inicio.getTime() + duracionMinutos * MINUTO };
    const ventanas = await this.ventanasBarbero(barbero, contexto);
    if (!cabeEnVentanas(candidato, ventanas)) {
      throw new BadRequestException('El horario seleccionado está fuera del turno del barbero');
    }
    const ocupados = await this.ocupadosBarbero(barberoId, sucursalId, fecha, excluirCitaId);
    if (ocupados.some((ocupado) => seSolapan(candidato, ocupado))) {
      throw new BadRequestException('El horario seleccionado ya no está disponible');
    }
  }

  async asignarBarbero(sucursalId: string, inicio: Date, duracionMinutos: number): Promise<string> {
    const fecha = fechaLocal(inicio).format('YYYY-MM-DD');
    const hora = fechaLocal(inicio).format('HH:mm');
    const disponibles = (await this.calcular(sucursalId, fecha, duracionMinutos)).filter((registro) =>
      registro.horarios.includes(hora),
    );
    if (disponibles.length === 0) {
      throw new BadRequestException('No hay barberos disponibles en el horario seleccionado');
    }
    const cargas = await Promise.all(
      disponibles.map(async (registro) => ({
        barberoId: registro.barberoId,
        carga: await this.citas.count({
          where: {
            barberoId: registro.barberoId,
            estado: In([EstadoCita.PENDIENTE, EstadoCita.CONFIRMADA]),
            inicio: MoreThan(inicioDelDia(fecha)),
            fin: LessThan(finDelDia(fecha)),
          },
        }),
      })),
    );
    cargas.sort((a, b) => a.carga - b.carga);
    return cargas[0].barberoId;
  }

  private async contextoDia(sucursalId: string, fecha: string): Promise<ContextoDia> {
    const diaSemana = dayjs.tz(fecha, ZONA_HORARIA).day();
    const horario = await this.sucursales.obtenerHorarioDelDia(sucursalId, diaSemana);
    if (!horario) {
      return { fecha, ventanaSucursal: null };
    }
    return {
      fecha,
      ventanaSucursal: {
        inicio: combinarFechaHora(fecha, horario.horaApertura.slice(0, 5)).getTime(),
        fin: combinarFechaHora(fecha, horario.horaCierre.slice(0, 5)).getTime(),
      },
    };
  }

  private async ventanasBarbero(barbero: Empleado, contexto: ContextoDia): Promise<Intervalo[]> {
    if (!contexto.ventanaSucursal || (await this.ausencias.estaAusente(barbero.id, contexto.fecha))) {
      return [];
    }
    const diaSemana = dayjs.tz(contexto.fecha, ZONA_HORARIA).day();
    const turnos = barbero.turnos ?? [];
    let ventanas: Intervalo[];
    if (turnos.length > 0) {
      ventanas = turnos
        .filter((turno) => turno.diaSemana === diaSemana)
        .map((turno) => ({
          inicio: combinarFechaHora(contexto.fecha, turno.horaInicio.slice(0, 5)).getTime(),
          fin: combinarFechaHora(contexto.fecha, turno.horaFin.slice(0, 5)).getTime(),
        }));
    } else {
      ventanas = this.ventanasPorTipoHorario(barbero.tipoHorario, diaSemana, contexto);
    }
    return ventanas
      .map((ventana) => intersectar(ventana, contexto.ventanaSucursal as Intervalo))
      .filter((ventana): ventana is Intervalo => ventana !== null);
  }

  private ventanasPorTipoHorario(tipo: TipoHorario, diaSemana: number, contexto: ContextoDia): Intervalo[] {
    const ventana = contexto.ventanaSucursal as Intervalo;
    if (tipo === TipoHorario.FINES_SEMANA) {
      return diaSemana === 0 || diaSemana === 6 ? [ventana] : [];
    }
    if (tipo === TipoHorario.MEDIO_TIEMPO) {
      const apertura = fechaLocal(new Date(ventana.inicio)).format('HH:mm');
      const mitad = horaAMinutos(apertura) + Math.floor((ventana.fin - ventana.inicio) / MINUTO / 2);
      return [{ inicio: ventana.inicio, fin: combinarFechaHora(contexto.fecha, minutosAHora(mitad)).getTime() }];
    }
    return [ventana];
  }

  private async ocupadosBarbero(barberoId: string, sucursalId: string, fecha: string, excluirCitaId?: string) {
    const desde = inicioDelDia(fecha);
    const hasta = finDelDia(fecha);
    const citas = await this.citas.find({
      where: [
        {
          barberoId,
          estado: EstadoCita.CONFIRMADA,
          inicio: LessThan(hasta),
          fin: MoreThan(desde),
          ...(excluirCitaId ? { id: Not(excluirCitaId) } : {}),
        },
        {
          barberoId,
          estado: EstadoCita.PENDIENTE,
          expiraEn: MoreThan(new Date()),
          inicio: LessThan(hasta),
          fin: MoreThan(desde),
          ...(excluirCitaId ? { id: Not(excluirCitaId) } : {}),
        },
      ],
    });
    const bloqueos = await this.bloqueos
      .createQueryBuilder('bloqueo')
      .where('bloqueo.sucursalId = :sucursalId', { sucursalId })
      .andWhere('bloqueo.inicio < :hasta AND bloqueo.fin > :desde', { desde, hasta })
      .andWhere(
        new Brackets((condicion) =>
          condicion.where('bloqueo.empleadoId IS NULL').orWhere('bloqueo.empleadoId = :barberoId', { barberoId }),
        ),
      )
      .getMany();
    return [
      ...citas.map((cita) => ({ inicio: cita.inicio.getTime(), fin: cita.fin.getTime() })),
      ...bloqueos.map((bloqueo) => ({ inicio: bloqueo.inicio.getTime(), fin: bloqueo.fin.getTime() })),
    ];
  }
}
