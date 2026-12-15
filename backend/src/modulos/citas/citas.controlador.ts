import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { CitasServicio } from './citas.servicio';
import { CancelarCitaDto, CrearCitaDto, FiltroCitasDto, ReprogramarCitaDto } from './dto/cita.dto';

@ApiTags('Citas')
@ApiBearerAuth()
@Controller()
export class CitasControlador {
  constructor(private readonly servicio: CitasServicio) {}

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO, Rol.CLIENTE)
  @Post('citas')
  crear(@Body() dto: CrearCitaDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.crear(dto, usuario);
  }

  @Roles(...ROLES_INTERNOS)
  @Get('citas')
  listar(@Query() filtro: FiltroCitasDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listar(filtro, usuario);
  }

  @Roles(Rol.CLIENTE)
  @Get('mi/citas')
  mias(@Query() filtro: FiltroCitasDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.listarDeCliente(usuario, filtro);
  }

  @Get('citas/:id')
  obtener(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.obtener(id, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO, Rol.CLIENTE)
  @Patch('citas/:id/reprogramar')
  reprogramar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReprogramarCitaDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.servicio.reprogramar(id, dto, usuario);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO, Rol.CLIENTE)
  @Patch('citas/:id/cancelar')
  cancelar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CancelarCitaDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.cancelar(id, dto, usuario);
  }

  @Roles(...ROLES_INTERNOS)
  @Patch('citas/:id/no-se-presento')
  noSePresento(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.marcarNoSePresento(id, usuario);
  }
}
