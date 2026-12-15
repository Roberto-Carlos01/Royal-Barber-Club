import 'reflect-metadata';
import { config } from 'dotenv';
import * as bcrypt from 'bcryptjs';
import { DataSource, EntityManager } from 'typeorm';
import { construirOpcionesBaseDatos } from '../../configuracion/opciones-base-datos';
import { sembrarEstructura } from './semilla-estructura';
import { sembrarPersonasYFormacion } from './semilla-personas-formacion';
import { sembrarInventario } from './semilla-inventario';
import { sembrarFlujoComercial } from './semilla-flujo-comercial';

config();

const CONTRASENA_DEMO = 'Barberia2026';

async function limpiarOperativo(gestor: EntityManager) {
  await gestor.query(`
    TRUNCATE TABLE
      auditoria,
      notificaciones,
      valoraciones,
      movimientos_puntos,
      comisiones,
      liquidaciones_comision,
      movimientos_caja,
      pagos,
      detalles_venta,
      ventas,
      detalles_atencion,
      atenciones,
      detalles_cita,
      citas,
      bloqueos_horario,
      movimientos_inventario,
      lotes_producto,
      stock_sucursal,
      capacitaciones_asistentes,
      capacitaciones,
      seminarios_marca,
      ausencias_empleado,
      asistencias,
      cajas
    RESTART IDENTITY CASCADE
  `);
}

async function sembrar(gestor: EntityManager) {
  if (process.argv.includes('--reiniciar')) {
    await limpiarOperativo(gestor);
  }
  const [hashAdmin, hashDemo] = await Promise.all([
    bcrypt.hash(process.env.ADMIN_CONTRASENA ?? 'Admin12345', 12),
    bcrypt.hash(CONTRASENA_DEMO, 12),
  ]);

  const estructura = await sembrarEstructura(gestor, hashAdmin, hashDemo);
  const clientes = await sembrarPersonasYFormacion(gestor, estructura, hashDemo);
  await sembrarInventario(gestor, estructura);
  await sembrarFlujoComercial(gestor, estructura, clientes);
}

async function principal() {
  const fuente = new DataSource(construirOpcionesBaseDatos(process.env));
  await fuente.initialize();
  await fuente.transaction(sembrar);
  await fuente.destroy();
  console.log('Semillas cargadas correctamente');
}

principal().catch((error) => {
  console.error(error);
  process.exit(1);
});
