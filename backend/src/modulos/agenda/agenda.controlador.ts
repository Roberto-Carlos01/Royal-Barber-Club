import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { Publico } from '../../comun/decoradores/publico.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { AgendaServicio } from './agenda.servicio';
import { DisponibilidadServicio } from './disponibilidad.servicio';
import { CatalogoServicio } from '../catalogo/catalogo.servicio';
import { ActualizarBloqueoDto, ConsultaCalendarioDto, ConsultaDisponibilidadDto, CrearBloqueoDto } from './dto/agenda.dto';

@ApiTags('Agenda')
@ApiBearerAuth()
@Controller('agenda')
export class AgendaControlador {
  constructor(
    private readonly agenda: AgendaServicio,
    private readonly disponibilidad: DisponibilidadServicio,
    private readonly catalogo: CatalogoServicio,
  ) {}

  @Publico()
  @Get('disponibilidad')
  async consultarDisponibilidad(@Query() consulta: ConsultaDisponibilidadDto) {
    const cotizacion = await this.catalogo.cotizar(consulta.serviciosIds, consulta.combosIds);
    const barberos = await this.disponibilidad.calcular(
      consulta.sucursalId,
      consulta.fecha,
      cotizacion.duracionTotal,
      consulta.barberoId,
      consulta.excluirCitaId,
    );
    return { fecha: consulta.fecha, duracionMinutos: cotizacion.duracionTotal, total: cotizacion.total, barberos };
  }

  @Roles(...ROLES_INTERNOS)
  @Get('calendario')
  calendario(@Query() consulta: ConsultaCalendarioDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.agenda.calendario(consulta, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post('bloqueos')
  crearBloqueo(@Body() dto: CrearBloqueoDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.agenda.crearBloqueo(dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch('bloqueos/:id')
  actualizarBloqueo(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarBloqueoDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.agenda.actualizarBloqueo(id, dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Delete('bloqueos/:id')
  eliminarBloqueo(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.agenda.eliminarBloqueo(id, usuario);
  }
}
