import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EntityManager, Repository } from 'typeorm';
import { BloqueoHorario } from './entidades/bloqueo-horario.entidad';
import { Cita } from '../citas/entidades/cita.entidad';
import { Capacitacion } from '../capacitaciones/entidades/capacitacion.entidad';
import { ActualizarBloqueoDto, ConsultaCalendarioDto, CrearBloqueoDto } from './dto/agenda.dto';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { EstadoCita } from '../../comun/enumeraciones/agenda.enum';
import { resolverSucursal, verificarAccesoSucursal } from '../../comun/utilidades/alcance-sucursal';
import { combinarFechaHora, finDelDia, inicioDelDia } from '../../comun/utilidades/fechas';
import { EVENTOS } from '../../comun/eventos/eventos-dominio';

export interface EventoCalendario {
  id: string;
  tipo: 'CITA' | 'BLOQUEO' | 'CAPACITACION';
  titulo: string;
  inicio: Date;
  fin: Date;
  estado: string | null;
  barberoId: string | null;
  sucursalId: string;
  detalle: Record<string, unknown>;
}

@Injectable()
export class AgendaServicio {
  constructor(
    @InjectRepository(BloqueoHorario)
    private readonly bloqueos: Repository<BloqueoHorario>,
    @InjectRepository(Cita)
    private readonly citas: Repository<Cita>,
    @InjectRepository(Capacitacion)
    private readonly capacitaciones: Repository<Capacitacion>,
    private readonly eventos: EventEmitter2,
  ) {}

  async calendario(consulta: ConsultaCalendarioDto, usuario: UsuarioSesion): Promise<EventoCalendario[]> {
    const sucursalId = resolverSucursal(usuario, consulta.sucursalId);
    const barberoId = usuario.rol === Rol.BARBERO ? (usuario.empleadoId ?? undefined) : consulta.barberoId;
    const desde = inicioDelDia(consulta.desde);
    const hasta = finDelDia(consulta.hasta);

    const consultaCitas = this.citas
      .createQueryBuilder('cita')
      .innerJoinAndSelect('cita.cliente', 'cliente')
      .innerJoinAndSelect('cita.barbero', 'barbero')
      .leftJoinAndSelect('cita.detallesServicio', 'detalle')
      .where('cita.inicio < :hasta AND cita.fin > :desde', { desde, hasta })
      .andWhere('cita.estado <> :cancelada', { cancelada: EstadoCita.CANCELADA });
    const consultaBloqueos = this.bloqueos
      .createQueryBuilder('bloqueo')
      .leftJoinAndSelect('bloqueo.empleado', 'empleado')
      .where('bloqueo.inicio < :hasta AND bloqueo.fin > :desde', { desde, hasta });
    const consultaCapacitaciones = this.capacitaciones
      .createQueryBuilder('capacitacion')
      .leftJoinAndSelect('capacitacion.asistentes', 'asistente')
      .where('capacitacion.fecha BETWEEN :desdeFecha AND :hastaFecha', {
        desdeFecha: consulta.desde.slice(0, 10),
        hastaFecha: consulta.hasta.slice(0, 10),
      });

    if (sucursalId) {
      consultaCitas.andWhere('cita.sucursalId = :sucursalId', { sucursalId });
      consultaBloqueos.andWhere('bloqueo.sucursalId = :sucursalId', { sucursalId });
      consultaCapacitaciones.andWhere('capacitacion.sucursalId = :sucursalId', { sucursalId });
    }
    if (barberoId) {
      consultaCitas.andWhere('cita.barberoId = :barberoId', { barberoId });
      consultaBloqueos.andWhere('(bloqueo.empleadoId IS NULL OR bloqueo.empleadoId = :barberoId)', { barberoId });
    }

    const [citas, bloqueos, capacitaciones] = await Promise.all([
      consultaCitas.getMany(),
      consultaBloqueos.getMany(),
      consultaCapacitaciones.getMany(),
    ]);

    return [
      ...citas.map<EventoCalendario>((cita) => ({
        id: cita.id,
        tipo: 'CITA',
        titulo: `${cita.cliente.nombreCompleto} · ${cita.detallesServicio.map((d) => d.nombre).join(', ')}`,
        inicio: cita.inicio,
        fin: cita.fin,
        estado: cita.estado,
        barberoId: cita.barberoId,
        sucursalId: cita.sucursalId,
        detalle: {
          codigoReferencia: cita.codigoReferencia,
          cliente: cita.cliente.nombreCompleto,
          telefono: cita.cliente.telefono,
          barbero: cita.barbero.nombreCompleto,
          precioTotal: cita.precioTotal,
          montoAdelanto: cita.montoAdelanto,
        },
      })),
      ...bloqueos
        .filter((bloqueo) => !bloqueo.capacitacionId)
        .map<EventoCalendario>((bloqueo) => ({
          id: bloqueo.id,
          tipo: 'BLOQUEO',
          titulo: bloqueo.motivo,
          inicio: bloqueo.inicio,
          fin: bloqueo.fin,
          estado: null,
          barberoId: bloqueo.empleadoId,
          sucursalId: bloqueo.sucursalId,
          detalle: { empleado: bloqueo.empleado?.nombreCompleto ?? 'Toda la sucursal' },
        })),
      ...capacitaciones
        .filter((capacitacion) => !barberoId || capacitacion.asistentes.some((asistente) => asistente.id === barberoId))
        .map<EventoCalendario>((capacitacion) => ({
          id: capacitacion.id,
          tipo: 'CAPACITACION',
          titulo: `${capacitacion.tipo === 'REUNION' ? 'Reunión' : 'Capacitación'}: ${capacitacion.tematica}`,
          inicio: combinarFechaHora(capacitacion.fecha, capacitacion.horaInicio.slice(0, 5)),
          fin: combinarFechaHora(capacitacion.fecha, capacitacion.horaFin.slice(0, 5)),
          estado: null,
          barberoId: null,
          sucursalId: capacitacion.sucursalId,
          detalle: {
            lugar: capacitacion.lugar,
            instructor: capacitacion.instructor,
            asistentes: capacitacion.asistentes.map((asistente) => asistente.nombreCompleto),
          },
        })),
    ].sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
  }

  async crearBloqueo(dto: CrearBloqueoDto, usuario: UsuarioSesion) {
    verificarAccesoSucursal(usuario, dto.sucursalId);
    this.validarRango(dto.inicio, dto.fin);
    const bloqueo = await this.bloqueos.save(
      this.bloqueos.create({
        sucursalId: dto.sucursalId,
        empleadoId: dto.empleadoId ?? null,
        inicio: new Date(dto.inicio),
        fin: new Date(dto.fin),
        motivo: dto.motivo,
      }),
    );
    this.eventos.emit(EVENTOS.BLOQUEO_ACTUALIZADO, { sucursalId: bloqueo.sucursalId });
    return bloqueo;
  }

  async actualizarBloqueo(id: string, dto: ActualizarBloqueoDto, usuario: UsuarioSesion) {
    const bloqueo = await this.obtenerBloqueo(id, usuario);
    if (dto.sucursalId) {
      verificarAccesoSucursal(usuario, dto.sucursalId);
      bloqueo.sucursalId = dto.sucursalId;
    }
    if (dto.empleadoId !== undefined) {
      bloqueo.empleadoId = dto.empleadoId ?? null;
    }
    if (dto.inicio) {
      bloqueo.inicio = new Date(dto.inicio);
    }
    if (dto.fin) {
      bloqueo.fin = new Date(dto.fin);
    }
    if (dto.motivo) {
      bloqueo.motivo = dto.motivo;
    }
    this.validarRango(bloqueo.inicio.toISOString(), bloqueo.fin.toISOString());
    const guardado = await this.bloqueos.save(bloqueo);
    this.eventos.emit(EVENTOS.BLOQUEO_ACTUALIZADO, { sucursalId: guardado.sucursalId });
    return guardado;
  }

  async eliminarBloqueo(id: string, usuario: UsuarioSesion) {
    const bloqueo = await this.obtenerBloqueo(id, usuario);
    await this.bloqueos.delete(id);
    this.eventos.emit(EVENTOS.BLOQUEO_ACTUALIZADO, { sucursalId: bloqueo.sucursalId });
    return { mensaje: 'Bloqueo eliminado' };
  }

  async sincronizarBloqueosCapacitacion(gestor: EntityManager, capacitacion: Capacitacion) {
    const repositorio = gestor.getRepository(BloqueoHorario);
    await repositorio.delete({ capacitacionId: capacitacion.id });
    if (!capacitacion.bloquearAgenda) {
      return;
    }
    const inicio = combinarFechaHora(capacitacion.fecha, capacitacion.horaInicio.slice(0, 5));
    const fin = combinarFechaHora(capacitacion.fecha, capacitacion.horaFin.slice(0, 5));
    const motivo = `${capacitacion.tipo === 'REUNION' ? 'Reunión' : 'Capacitación'}: ${capacitacion.tematica}`.slice(0, 200);
    const registros = capacitacion.asistentes.map((asistente) =>
      repositorio.create({
        sucursalId: capacitacion.sucursalId,
        empleadoId: asistente.id,
        inicio,
        fin,
        motivo,
        capacitacionId: capacitacion.id,
      }),
    );
    await repositorio.save(registros);
  }

  notificarCambioBloqueos(sucursalId: string) {
    this.eventos.emit(EVENTOS.BLOQUEO_ACTUALIZADO, { sucursalId });
  }

  private async obtenerBloqueo(id: string, usuario: UsuarioSesion) {
    const bloqueo = await this.bloqueos.findOne({ where: { id } });
    if (!bloqueo) {
      throw new NotFoundException('Bloqueo no encontrado');
    }
    verificarAccesoSucursal(usuario, bloqueo.sucursalId);
    return bloqueo;
  }

  private validarRango(inicio: string, fin: string) {
    if (new Date(inicio).getTime() >= new Date(fin).getTime()) {
      throw new BadRequestException('El inicio del bloqueo debe ser anterior a su fin');
    }
  }
}
