import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { FiltroReporteDto } from './dto/reporte.dto';
import { UsuarioSesion } from '../../comun/interfaces/usuario-sesion.interface';
import { resolverSucursal } from '../../comun/utilidades/alcance-sucursal';
import { ahoraLocal, finDelDia, inicioDelDia, ZONA_HORARIA } from '../../comun/utilidades/fechas';
import { redondear } from '../../comun/utilidades/monto';

type Fila = Record<string, string | number | null>;

const UNIDAD_AGRUPACION: Record<FiltroReporteDto['agrupacion'], string> = {
  DIA: 'day',
  SEMANA: 'week',
  MES: 'month',
};

@Injectable()
export class ReportesServicio {
  constructor(private readonly fuenteDatos: DataSource) {}

  async ingresos(filtro: FiltroReporteDto, usuario: UsuarioSesion) {
    const { parametros, condicionSucursal } = this.parametros(filtro, usuario, 'p.sucursal_id');
    const unidad = UNIDAD_AGRUPACION[filtro.agrupacion];
    const periodos = await this.consultar(
      `SELECT to_char(date_trunc('${unidad}', p.creado_en AT TIME ZONE '${ZONA_HORARIA}'), 'YYYY-MM-DD') AS periodo,
              s.nombre AS sucursal,
              SUM(CASE WHEN p.tipo = 'ATENCION' THEN p.monto ELSE 0 END) AS servicios,
              SUM(CASE WHEN p.tipo = 'ADELANTO' THEN p.monto ELSE 0 END) AS adelantos,
              SUM(CASE WHEN p.tipo = 'VENTA' THEN p.monto ELSE 0 END) AS productos,
              SUM(CASE WHEN p.metodo = 'EFECTIVO' THEN p.monto ELSE 0 END) AS efectivo,
              SUM(CASE WHEN p.metodo = 'QR' THEN p.monto ELSE 0 END) AS qr,
              SUM(p.monto) AS total
         FROM pagos p
         JOIN sucursales s ON s.id = p.sucursal_id
        WHERE p.estado = 'CONFIRMADO' AND p.eliminado_en IS NULL
          AND p.creado_en BETWEEN $1 AND $2 ${condicionSucursal}
        GROUP BY 1, 2
        ORDER BY 1, 2`,
      parametros,
    );
    const porSucursal = await this.consultar(
      `SELECT s.id AS "sucursalId", s.nombre AS sucursal, COALESCE(SUM(p.monto), 0) AS total
         FROM sucursales s
         LEFT JOIN pagos p ON p.sucursal_id = s.id AND p.estado = 'CONFIRMADO' AND p.eliminado_en IS NULL
              AND p.creado_en BETWEEN $1 AND $2
        WHERE s.eliminado_en IS NULL ${condicionSucursal.replace('p.sucursal_id', 's.id')}
        GROUP BY s.id, s.nombre
        ORDER BY total DESC`,
      parametros,
    );
    return {
      periodos,
      porSucursal,
      totalGeneral: redondear(porSucursal.reduce((suma, fila) => suma + Number(fila.total), 0)),
    };
  }

  async productividadBarberos(filtro: FiltroReporteDto, usuario: UsuarioSesion) {
    const { parametros, condicionSucursal } = this.parametros(filtro, usuario, 'e.sucursal_id');
    return this.consultar(
      `SELECT e.id AS "barberoId", e.nombre_completo AS barbero, s.nombre AS sucursal,
              COALESCE(a.atenciones, 0) AS atenciones,
              COALESCE(a.ingresos_servicios, 0) AS "ingresosServicios",
              COALESCE(v.ventas_productos, 0) AS "ventasProductos",
              COALESCE(c.comisiones, 0) AS comisiones,
              COALESCE(r.promedio, 0) AS "valoracionPromedio",
              COALESCE(r.cantidad, 0) AS valoraciones
         FROM empleados e
         JOIN sucursales s ON s.id = e.sucursal_id
         LEFT JOIN (
           SELECT barbero_id, COUNT(*) AS atenciones, SUM(total) AS ingresos_servicios
             FROM atenciones WHERE estado = 'PAGADA' AND eliminado_en IS NULL AND inicio BETWEEN $1 AND $2
            GROUP BY barbero_id
         ) a ON a.barbero_id = e.id
         LEFT JOIN (
           SELECT vendedor_id, SUM(total) AS ventas_productos
             FROM ventas WHERE eliminado_en IS NULL AND creado_en BETWEEN $1 AND $2
            GROUP BY vendedor_id
         ) v ON v.vendedor_id = e.id
         LEFT JOIN (
           SELECT empleado_id, SUM(monto) AS comisiones
             FROM comisiones WHERE eliminado_en IS NULL AND creado_en BETWEEN $1 AND $2
            GROUP BY empleado_id
         ) c ON c.empleado_id = e.id
         LEFT JOIN (
           SELECT at.barbero_id, ROUND(AVG(va.puntuacion)::numeric, 2) AS promedio, COUNT(*) AS cantidad
             FROM valoraciones va JOIN atenciones at ON at.id = va.atencion_id
            WHERE va.creado_en BETWEEN $1 AND $2
            GROUP BY at.barbero_id
         ) r ON r.barbero_id = e.id
        WHERE e.eliminado_en IS NULL ${condicionSucursal}
        ORDER BY "ingresosServicios" DESC`,
      parametros,
    );
  }

  async serviciosPopulares(filtro: FiltroReporteDto, usuario: UsuarioSesion) {
    const { parametros, condicionSucursal } = this.parametros(filtro, usuario, 'a.sucursal_id');
    return this.consultar(
      `SELECT d.nombre AS servicio,
              CASE WHEN d.combo_id IS NULL THEN 'SERVICIO' ELSE 'COMBO' END AS tipo,
              COUNT(*) AS cantidad,
              SUM(d.precio_unitario) AS ingresos
         FROM detalles_atencion d
         JOIN atenciones a ON a.id = d.atencion_id
        WHERE a.eliminado_en IS NULL AND a.estado <> 'EN_CURSO' AND a.inicio BETWEEN $1 AND $2 ${condicionSucursal}
        GROUP BY d.nombre, tipo
        ORDER BY cantidad DESC
        LIMIT 20`,
      parametros,
    );
  }

  async ocupacion(filtro: FiltroReporteDto, usuario: UsuarioSesion) {
    const { parametros, condicionSucursal } = this.parametros(filtro, usuario, 'c.sucursal_id');
    const horasPico = await this.consultar(
      `SELECT EXTRACT(DOW FROM c.inicio AT TIME ZONE '${ZONA_HORARIA}')::int AS "diaSemana",
              EXTRACT(HOUR FROM c.inicio AT TIME ZONE '${ZONA_HORARIA}')::int AS hora,
              COUNT(*) AS cantidad
         FROM (
           SELECT sucursal_id, inicio FROM citas
            WHERE estado IN ('CONFIRMADA', 'COMPLETADA') AND eliminado_en IS NULL AND inicio BETWEEN $1 AND $2
           UNION ALL
           SELECT sucursal_id, inicio FROM atenciones
            WHERE cita_id IS NULL AND eliminado_en IS NULL AND inicio BETWEEN $1 AND $2
         ) c
        WHERE TRUE ${condicionSucursal}
        GROUP BY 1, 2
        ORDER BY 1, 2`,
      parametros,
    );
    const estados = await this.consultar(
      `SELECT c.estado, COUNT(*) AS cantidad
         FROM citas c
        WHERE c.eliminado_en IS NULL AND c.inicio BETWEEN $1 AND $2 ${condicionSucursal}
        GROUP BY c.estado`,
      parametros,
    );
    const minutos = await this.consultar(
      `SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (COALESCE(c.fin, c.inicio) - c.inicio)) / 60), 0) AS "minutosOcupados"
         FROM (
           SELECT sucursal_id, inicio, fin FROM citas
            WHERE estado IN ('CONFIRMADA', 'COMPLETADA') AND eliminado_en IS NULL AND inicio BETWEEN $1 AND $2
           UNION ALL
           SELECT sucursal_id, inicio, fin FROM atenciones
            WHERE cita_id IS NULL AND eliminado_en IS NULL AND inicio BETWEEN $1 AND $2
         ) c
        WHERE TRUE ${condicionSucursal}`,
      parametros,
    );
    const capacidad = await this.capacidadMinutos(filtro, usuario);
    const ocupados = Number(minutos[0]?.minutosOcupados ?? 0);
    return {
      horasPico,
      estadosCitas: estados,
      minutosOcupados: Math.round(ocupados),
      minutosDisponibles: capacidad,
      porcentajeOcupacion: capacidad > 0 ? redondear((ocupados / capacidad) * 100) : 0,
    };
  }

  async clientesNuevosRecurrentes(filtro: FiltroReporteDto, usuario: UsuarioSesion) {
    const { parametros, condicionSucursal } = this.parametros(filtro, usuario, 'a.sucursal_id');
    const unidad = UNIDAD_AGRUPACION[filtro.agrupacion];
    return this.consultar(
      `WITH primeras AS (
         SELECT cliente_id, MIN(inicio) AS primera FROM atenciones
          WHERE cliente_id IS NOT NULL AND eliminado_en IS NULL GROUP BY cliente_id
       )
       SELECT to_char(date_trunc('${unidad}', a.inicio AT TIME ZONE '${ZONA_HORARIA}'), 'YYYY-MM-DD') AS periodo,
              COUNT(DISTINCT a.cliente_id) FILTER (WHERE date_trunc('${unidad}', p.primera) = date_trunc('${unidad}', a.inicio)) AS nuevos,
              COUNT(DISTINCT a.cliente_id) FILTER (WHERE date_trunc('${unidad}', p.primera) < date_trunc('${unidad}', a.inicio)) AS recurrentes,
              COUNT(*) FILTER (WHERE a.cliente_id IS NULL) AS "sinRegistro"
         FROM atenciones a
         LEFT JOIN primeras p ON p.cliente_id = a.cliente_id
        WHERE a.eliminado_en IS NULL AND a.inicio BETWEEN $1 AND $2 ${condicionSucursal}
        GROUP BY 1
        ORDER BY 1`,
      parametros,
    );
  }

  async movimientoInventario(filtro: FiltroReporteDto, usuario: UsuarioSesion) {
    const { parametros, condicionSucursal } = this.parametros(filtro, usuario, 'm.sucursal_id');
    return this.consultar(
      `SELECT pr.nombre AS producto, s.nombre AS sucursal,
              SUM(CASE WHEN m.cantidad > 0 THEN m.cantidad ELSE 0 END) AS entradas,
              SUM(CASE WHEN m.cantidad < 0 THEN -m.cantidad ELSE 0 END) AS salidas,
              COALESCE(st.cantidad, 0) AS "stockActual",
              COALESCE(st.stock_minimo, 0) AS "stockMinimo"
         FROM movimientos_inventario m
         JOIN productos pr ON pr.id = m.producto_id
         JOIN sucursales s ON s.id = m.sucursal_id
         LEFT JOIN stock_sucursal st ON st.producto_id = m.producto_id AND st.sucursal_id = m.sucursal_id
        WHERE m.eliminado_en IS NULL AND m.creado_en BETWEEN $1 AND $2 ${condicionSucursal}
        GROUP BY pr.nombre, s.nombre, st.cantidad, st.stock_minimo
        ORDER BY salidas DESC`,
      parametros,
    );
  }

  async panel(usuario: UsuarioSesion, sucursalSolicitada?: string) {
    const hoy = ahoraLocal().format('YYYY-MM-DD');
    const inicioMes = ahoraLocal().startOf('month').format('YYYY-MM-DD');
    const sucursalId = resolverSucursal(usuario, sucursalSolicitada) ?? null;
    const dia = [inicioDelDia(hoy), finDelDia(hoy), sucursalId];
    const mes = [inicioDelDia(inicioMes), finDelDia(hoy), sucursalId];
    const semana = [inicioDelDia(ahoraLocal().subtract(6, 'day').format('YYYY-MM-DD')), finDelDia(hoy), sucursalId];
    const filtroSucursal = (columna: string, posicion = 3) => `($${posicion}::uuid IS NULL OR ${columna} = $${posicion}::uuid)`;
    const [ingresosHoy, ingresosMes, citasHoy, atencionesHoy, pagosPendientes, stockBajo, valoracion, clientesNuevos] =
      await Promise.all([
        this.escalar(`SELECT COALESCE(SUM(monto),0) AS v FROM pagos WHERE estado='CONFIRMADO' AND creado_en BETWEEN $1 AND $2 AND ${filtroSucursal('sucursal_id')}`, dia),
        this.escalar(`SELECT COALESCE(SUM(monto),0) AS v FROM pagos WHERE estado='CONFIRMADO' AND creado_en BETWEEN $1 AND $2 AND ${filtroSucursal('sucursal_id')}`, mes),
        this.escalar(`SELECT COUNT(*) AS v FROM citas WHERE estado IN ('PENDIENTE','CONFIRMADA','COMPLETADA') AND inicio BETWEEN $1 AND $2 AND ${filtroSucursal('sucursal_id')}`, dia),
        this.escalar(`SELECT COUNT(*) AS v FROM atenciones WHERE inicio BETWEEN $1 AND $2 AND ${filtroSucursal('sucursal_id')}`, dia),
        this.escalar(`SELECT COUNT(*) AS v FROM pagos WHERE estado='PENDIENTE' AND tipo='ADELANTO' AND ${filtroSucursal('sucursal_id', 1)}`, [sucursalId]),
        this.escalar(`SELECT COUNT(*) AS v FROM stock_sucursal WHERE cantidad <= stock_minimo AND ${filtroSucursal('sucursal_id', 1)}`, [sucursalId]),
        this.escalar(`SELECT COALESCE(ROUND(AVG(va.puntuacion)::numeric,2),0) AS v FROM valoraciones va JOIN atenciones a ON a.id = va.atencion_id WHERE va.creado_en BETWEEN $1 AND $2 AND ${filtroSucursal('a.sucursal_id')}`, mes),
        this.escalar(`SELECT COUNT(*) AS v FROM clientes WHERE eliminado_en IS NULL AND creado_en BETWEEN $1 AND $2`, [mes[0], mes[1]]),
      ]);
    const ingresosSemana = await this.consultar(
      `SELECT to_char(creado_en AT TIME ZONE '${ZONA_HORARIA}', 'YYYY-MM-DD') AS dia, SUM(monto) AS total
         FROM pagos WHERE estado='CONFIRMADO' AND creado_en BETWEEN $1 AND $2 AND ${filtroSucursal('sucursal_id')}
        GROUP BY 1 ORDER BY 1`,
      semana,
    );
    const proximasCitas = await this.consultar(
      `SELECT c.id, c.inicio, c.estado, cl.nombre_completo AS cliente, e.nombre_completo AS barbero
         FROM citas c JOIN clientes cl ON cl.id = c.cliente_id JOIN empleados e ON e.id = c.barbero_id
        WHERE c.estado IN ('PENDIENTE','CONFIRMADA') AND c.inicio BETWEEN NOW() AND $1 AND ${filtroSucursal('c.sucursal_id', 2)}
        ORDER BY c.inicio LIMIT 8`,
      [finDelDia(hoy), sucursalId],
    );
    return {
      ingresosHoy,
      ingresosMes,
      citasHoy,
      atencionesHoy,
      pagosPendientes,
      productosStockBajo: stockBajo,
      valoracionPromedioMes: valoracion,
      clientesNuevosMes: clientesNuevos,
      ingresosUltimos7Dias: ingresosSemana,
      proximasCitas,
    };
  }

  aCsv(filas: Fila[]): string {
    if (filas.length === 0) {
      return '';
    }
    const columnas = Object.keys(filas[0]);
    const escapar = (valor: unknown) => {
      const texto = valor === null || valor === undefined ? '' : String(valor);
      return /[",;\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
    };
    return [columnas.join(','), ...filas.map((fila) => columnas.map((columna) => escapar(fila[columna])).join(','))].join('\n');
  }

  private async capacidadMinutos(filtro: FiltroReporteDto, usuario: UsuarioSesion) {
    const { parametros, condicionSucursal } = this.parametros(filtro, usuario, 'h.sucursal_id');
    const filas = await this.consultar(
      `SELECT COALESCE(SUM(
                EXTRACT(EPOCH FROM (h.hora_cierre - h.hora_apertura)) / 60 *
                (SELECT COUNT(*) FROM empleados e WHERE e.sucursal_id = h.sucursal_id AND e.eliminado_en IS NULL)
              ), 0) AS minutos
         FROM generate_series($1::timestamptz, $2::timestamptz, INTERVAL '1 day') AS dia
         JOIN horarios_sucursal h ON h.dia_semana = EXTRACT(DOW FROM dia AT TIME ZONE '${ZONA_HORARIA}')
        WHERE h.eliminado_en IS NULL ${condicionSucursal}`,
      parametros,
    );
    return Math.round(Number(filas[0]?.minutos ?? 0));
  }

  private parametros(filtro: FiltroReporteDto, usuario: UsuarioSesion, columnaSucursal: string) {
    const sucursalId = resolverSucursal(usuario, filtro.sucursalId);
    const parametros: unknown[] = [inicioDelDia(filtro.desde), finDelDia(filtro.hasta)];
    let condicionSucursal = '';
    if (sucursalId) {
      parametros.push(sucursalId);
      condicionSucursal = `AND ${columnaSucursal} = $3`;
    }
    return { parametros, condicionSucursal };
  }

  private async consultar(sql: string, parametros: unknown[]): Promise<Fila[]> {
    const filas: Fila[] = await this.fuenteDatos.query(sql, parametros);
    return filas.map((fila) => {
      const convertida: Fila = {};
      for (const [clave, valor] of Object.entries(fila)) {
        convertida[clave] = typeof valor === 'string' && /^-?[0-9]+(\.[0-9]+)?$/.test(valor) ? Number(valor) : valor;
      }
      return convertida;
    });
  }

  private async escalar(sql: string, parametros: unknown[]) {
    const filas = await this.consultar(sql, parametros);
    return Number(filas[0]?.v ?? 0);
  }
}
