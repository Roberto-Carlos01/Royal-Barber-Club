import { BadRequestException, Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { AsistenciasServicio } from './asistencias.servicio';
import { FiltroAsistenciaDto, RegistrarAsistenciaManualDto } from './dto/asistencia-ausencia.dto';

@ApiTags('Asistencias')
@ApiBearerAuth()
@Roles(...ROLES_INTERNOS)
@Controller('asistencias')
export class AsistenciasControlador {
  constructor(private readonly servicio: AsistenciasServicio) {}

  @Get()
  listar(@Query() filtro: FiltroAsistenciaDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Get('hoy')
  hoy(@UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.hoy(this.empleadoPropio(usuario));
  }

  @Post('ingreso')
  ingreso(@UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.registrarIngreso(this.empleadoPropio(usuario), usuario);
  }

  @Post('salida')
  salida(@UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.registrarSalida(this.empleadoPropio(usuario), usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post('ingreso-manual')
  ingresoManual(@Body() dto: RegistrarAsistenciaManualDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.registrarIngreso(dto.empleadoId, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post('salida-manual')
  salidaManual(@Body() dto: RegistrarAsistenciaManualDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.registrarSalida(dto.empleadoId, usuario);
  }

  private empleadoPropio(usuario: UsuarioSesion) {
    if (!usuario.empleadoId) {
      throw new BadRequestException('El usuario no está registrado como empleado');
    }
    return usuario.empleadoId;
  }
}
