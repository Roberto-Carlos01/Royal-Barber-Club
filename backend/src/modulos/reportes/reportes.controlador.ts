import { Controller, Get, Query, Res, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { UsuarioActual } from '../../comun/decoradores/usuario-actual.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { ReportesServicio } from './reportes.servicio';
import { FiltroPanelDto, FiltroReporteDto } from './dto/reporte.dto';
import { DocumentoPdfOpciones, GeneradorPdfServicio } from './generador-pdf.servicio';

type Fila = Record<string, string | number | null>;

@ApiTags('Reportes')
@ApiBearerAuth()
@Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
@Controller('reportes')
export class ReportesControlador {
  constructor(
    private readonly servicio: ReportesServicio,
    private readonly pdf: GeneradorPdfServicio,
  ) {}

  @Get('panel')
  panel(@Query() filtro: FiltroPanelDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.servicio.panel(usuario, filtro.sucursalId);
  }

  @Get('ejecutivo')
  async ejecutivo(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const [ingresos, productividad, servicios, ocupacion] = await Promise.all([
      this.servicio.ingresos(filtro, usuario),
      this.servicio.productividadBarberos(filtro, usuario),
      this.servicio.serviciosPopulares(filtro, usuario),
      this.servicio.ocupacion(filtro, usuario),
    ]);
    const buffer = await this.pdf.generar({
      titulo: 'Informe Ejecutivo Consolidado',
      subtitulo: `Periodo: ${filtro.desde} al ${filtro.hasta}`,
      resumen: [
        { etiqueta: 'Ingresos totales', valor: `Bs ${ingresos.totalGeneral.toFixed(2)}` },
        { etiqueta: 'Ocupación de agenda', valor: `${ocupacion.porcentajeOcupacion}%` },
        { etiqueta: 'Minutos ocupados', valor: `${ocupacion.minutosOcupados} min` },
        { etiqueta: 'Barberos evaluados', valor: String(productividad.length) },
      ],
      secciones: [
        {
          subtitulo: 'Ingresos por sucursal',
          columnas: [
            { clave: 'sucursal', titulo: 'Sucursal', ancho: 3 },
            { clave: 'total', titulo: 'Total recaudado', ancho: 2, alineacion: 'right', formato: 'moneda' },
          ],
          filas: ingresos.porSucursal,
        },
        {
          subtitulo: 'Productividad por barbero',
          columnas: [
            { clave: 'barbero', titulo: 'Barbero', ancho: 2.5 },
            { clave: 'sucursal', titulo: 'Sucursal', ancho: 1.5 },
            { clave: 'atenciones', titulo: 'Atenciones', ancho: 1, alineacion: 'right', formato: 'numero' },
            { clave: 'ingresosServicios', titulo: 'Servicios', ancho: 1.5, alineacion: 'right', formato: 'moneda' },
            { clave: 'comisiones', titulo: 'Comisiones', ancho: 1.5, alineacion: 'right', formato: 'moneda' },
          ],
          filas: productividad,
        },
        {
          subtitulo: 'Servicios más solicitados',
          columnas: [
            { clave: 'servicio', titulo: 'Servicio / Combo', ancho: 3 },
            { clave: 'tipo', titulo: 'Tipo', ancho: 1.2 },
            { clave: 'cantidad', titulo: 'Cantidad', ancho: 1, alineacion: 'right', formato: 'numero' },
            { clave: 'ingresos', titulo: 'Ingresos', ancho: 1.5, alineacion: 'right', formato: 'moneda' },
          ],
          filas: servicios.slice(0, 12),
        },
      ],
    });
    return this.enviarPdf(respuesta, `reporte-ejecutivo-${filtro.desde}-${filtro.hasta}.pdf`, buffer);
  }

  @Get('ingresos')
  async ingresos(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const resultado = await this.servicio.ingresos(filtro, usuario);
    return this.responder(filtro, respuesta, 'ingresos', resultado, resultado.periodos, {
      titulo: 'Reporte de Ingresos',
      subtitulo: `Periodo: ${filtro.desde} al ${filtro.hasta} · Agrupación: ${filtro.agrupacion}`,
      resumen: [
        { etiqueta: 'Total recaudado', valor: `Bs ${resultado.totalGeneral.toFixed(2)}` },
        ...resultado.porSucursal.map((s) => ({ etiqueta: String(s.sucursal), valor: `Bs ${Number(s.total).toFixed(2)}` })),
      ],
      secciones: [
        {
          subtitulo: 'Detalle por periodo y sucursal',
          columnas: [
            { clave: 'periodo', titulo: 'Periodo', ancho: 1.4 },
            { clave: 'sucursal', titulo: 'Sucursal', ancho: 1.6 },
            { clave: 'servicios', titulo: 'Servicios', ancho: 1.2, alineacion: 'right', formato: 'moneda' },
            { clave: 'adelantos', titulo: 'Adelantos', ancho: 1.2, alineacion: 'right', formato: 'moneda' },
            { clave: 'productos', titulo: 'Productos', ancho: 1.2, alineacion: 'right', formato: 'moneda' },
            { clave: 'total', titulo: 'Total', ancho: 1.3, alineacion: 'right', formato: 'moneda' },
          ],
          filas: resultado.periodos,
        },
      ],
    });
  }

  @Get('productividad-barberos')
  async productividad(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const filas = await this.servicio.productividadBarberos(filtro, usuario);
    return this.responder(filtro, respuesta, 'productividad-barberos', filas, filas, {
      titulo: 'Productividad por Barbero',
      subtitulo: `Periodo: ${filtro.desde} al ${filtro.hasta}`,
      secciones: [
        {
          columnas: [
            { clave: 'barbero', titulo: 'Barbero', ancho: 2.3 },
            { clave: 'sucursal', titulo: 'Sucursal', ancho: 1.4 },
            { clave: 'atenciones', titulo: 'Atenc.', ancho: 0.9, alineacion: 'right', formato: 'numero' },
            { clave: 'ingresosServicios', titulo: 'Servicios', ancho: 1.3, alineacion: 'right', formato: 'moneda' },
            { clave: 'ventasProductos', titulo: 'Productos', ancho: 1.3, alineacion: 'right', formato: 'moneda' },
            { clave: 'comisiones', titulo: 'Comisiones', ancho: 1.3, alineacion: 'right', formato: 'moneda' },
            { clave: 'valoracionPromedio', titulo: 'Prom.', ancho: 0.8, alineacion: 'right', formato: 'numero' },
          ],
          filas,
        },
      ],
    });
  }

  @Get('servicios-populares')
  async serviciosPopulares(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const filas = await this.servicio.serviciosPopulares(filtro, usuario);
    return this.responder(filtro, respuesta, 'servicios-populares', filas, filas, {
      titulo: 'Servicios Más Solicitados',
      subtitulo: `Periodo: ${filtro.desde} al ${filtro.hasta}`,
      secciones: [
        {
          columnas: [
            { clave: 'servicio', titulo: 'Servicio / Combo', ancho: 3 },
            { clave: 'tipo', titulo: 'Tipo', ancho: 1.2 },
            { clave: 'cantidad', titulo: 'Veces', ancho: 1, alineacion: 'right', formato: 'numero' },
            { clave: 'ingresos', titulo: 'Ingresos', ancho: 1.5, alineacion: 'right', formato: 'moneda' },
          ],
          filas,
        },
      ],
    });
  }

  @Get('ocupacion')
  async ocupacion(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const resultado = await this.servicio.ocupacion(filtro, usuario);
    return this.responder(filtro, respuesta, 'ocupacion', resultado, resultado.horasPico, {
      titulo: 'Ocupación de Agenda',
      subtitulo: `Periodo: ${filtro.desde} al ${filtro.hasta}`,
      resumen: [
        { etiqueta: 'Ocupación', valor: `${resultado.porcentajeOcupacion}%` },
        { etiqueta: 'Minutos ocupados', valor: `${resultado.minutosOcupados} min` },
        { etiqueta: 'Capacidad disponible', valor: `${resultado.minutosDisponibles} min` },
      ],
      secciones: [
        {
          subtitulo: 'Distribución por estado de cita',
          columnas: [
            { clave: 'estado', titulo: 'Estado', ancho: 3 },
            { clave: 'cantidad', titulo: 'Cantidad', ancho: 1.5, alineacion: 'right', formato: 'numero' },
          ],
          filas: resultado.estadosCitas,
        },
      ],
    });
  }

  @Get('clientes-nuevos-recurrentes')
  async clientes(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const filas = await this.servicio.clientesNuevosRecurrentes(filtro, usuario);
    return this.responder(filtro, respuesta, 'clientes-nuevos-recurrentes', filas, filas, {
      titulo: 'Clientes Nuevos vs. Recurrentes',
      subtitulo: `Periodo: ${filtro.desde} al ${filtro.hasta}`,
      secciones: [
        {
          columnas: [
            { clave: 'periodo', titulo: 'Periodo', ancho: 2 },
            { clave: 'nuevos', titulo: 'Nuevos', ancho: 1.2, alineacion: 'right', formato: 'numero' },
            { clave: 'recurrentes', titulo: 'Recurrentes', ancho: 1.2, alineacion: 'right', formato: 'numero' },
            { clave: 'sinRegistro', titulo: 'Sin registro', ancho: 1.2, alineacion: 'right', formato: 'numero' },
          ],
          filas,
        },
      ],
    });
  }

  @Get('movimiento-inventario')
  async inventario(@Query() filtro: FiltroReporteDto, @UsuarioActual() usuario: UsuarioSesion, @Res({ passthrough: true }) respuesta: Response) {
    const filas = await this.servicio.movimientoInventario(filtro, usuario);
    return this.responder(filtro, respuesta, 'movimiento-inventario', filas, filas, {
      titulo: 'Movimiento de Inventario',
      subtitulo: `Periodo: ${filtro.desde} al ${filtro.hasta}`,
      secciones: [
        {
          columnas: [
            { clave: 'producto', titulo: 'Producto', ancho: 2.6 },
            { clave: 'sucursal', titulo: 'Sucursal', ancho: 1.5 },
            { clave: 'entradas', titulo: 'Entradas', ancho: 1, alineacion: 'right', formato: 'numero' },
            { clave: 'salidas', titulo: 'Salidas', ancho: 1, alineacion: 'right', formato: 'numero' },
            { clave: 'stockActual', titulo: 'Stock', ancho: 1, alineacion: 'right', formato: 'numero' },
            { clave: 'stockMinimo', titulo: 'Mínimo', ancho: 1, alineacion: 'right', formato: 'numero' },
          ],
          filas,
        },
      ],
    });
  }

  private async responder(
    filtro: FiltroReporteDto,
    respuesta: Response,
    nombre: string,
    resultado: unknown,
    filasCsv: Fila[],
    opcionesPdf: DocumentoPdfOpciones,
  ) {
    if (filtro.formato === 'csv') {
      respuesta.setHeader('Content-Type', 'text/csv; charset=utf-8');
      respuesta.setHeader('Content-Disposition', `attachment; filename="${nombre}-${filtro.desde}-${filtro.hasta}.csv"`);
      return this.servicio.aCsv(filasCsv);
    }
    if (filtro.formato === 'pdf') {
      const buffer = await this.pdf.generar(opcionesPdf);
      return this.enviarPdf(respuesta, `${nombre}-${filtro.desde}-${filtro.hasta}.pdf`, buffer);
    }
    return resultado;
  }

  private enviarPdf(respuesta: Response, nombreArchivo: string, buffer: Buffer) {
    respuesta.setHeader('Content-Type', 'application/pdf');
    respuesta.setHeader('Content-Disposition', `inline; filename="${nombreArchivo}"`);
    return new StreamableFile(buffer);
  }
}
