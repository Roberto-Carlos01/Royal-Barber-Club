import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { ReportesServicio } from './reportes.servicio';
import { FiltroPanelDto, FiltroReporteDto } from './dto/reporte.dto';

@ApiTags('Reportes')
@ApiBearerAuth()
@Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
@Controller('reportes')
export class ReportesControlador {
  constructor(private readonly servicio: ReportesServicio) {}

  @Get('panel')
  panel(@Query() filtro: FiltroPanelDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.panel(usuario, filtro.sucursalId);
  }

  @Get('ingresos')
  async ingresos(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const resultado = await this.servicio.ingresos(filtro, usuario);
    return this.responder(filtro, respuesta, 'ingresos', resultado, resultado.periodos);
  }

  @Get('productividad-barberos')
  async productividad(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const filas = await this.servicio.productividadBarberos(filtro, usuario);
    return this.responder(filtro, respuesta, 'productividad-barberos', filas, filas);
  }

  @Get('servicios-populares')
  async serviciosPopulares(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const filas = await this.servicio.serviciosPopulares(filtro, usuario);
    return this.responder(filtro, respuesta, 'servicios-populares', filas, filas);
  }

  @Get('ocupacion')
  async ocupacion(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const resultado = await this.servicio.ocupacion(filtro, usuario);
    return this.responder(filtro, respuesta, 'ocupacion', resultado, resultado.horasPico);
  }

  @Get('clientes-nuevos-recurrentes')
  async clientes(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const filas = await this.servicio.clientesNuevosRecurrentes(filtro, usuario);
    return this.responder(filtro, respuesta, 'clientes', filas, filas);
  }

  @Get('movimiento-inventario')
  async inventario(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const filas = await this.servicio.movimientoInventario(filtro, usuario);
    return this.responder(filtro, respuesta, 'movimiento-inventario', filas, filas);
  }

  private responder(
    filtro: FiltroReporteDto,
    respuesta: Response,
    nombre: string,
    resultado: unknown,
    filasCsv: Record<string, string | number | null>[],
  ) {
    if (filtro.formato === 'csv') {
      respuesta.setHeader('Content-Type', 'text/csv; charset=utf-8');
      respuesta.setHeader('Content-Disposition', `attachment; filename="${nombre}-${filtro.desde}-${filtro.hasta}.csv"`);
      return this.servicio.aCsv(filasCsv);
    }
    return resultado;
  }
}
