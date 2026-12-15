import 'reflect-metadata';
import { config } from 'dotenv';
import * as bcrypt from 'bcryptjs';
import { DataSource, EntityManager } from 'typeorm';
import { construirOpcionesBaseDatos } from '../../configuracion/opciones-base-datos';
import { Sucursal } from '../../modulos/sucursales/entidades/sucursal.entidad';
import { HorarioSucursal } from '../../modulos/sucursales/entidades/horario-sucursal.entidad';
import { Usuario } from '../../modulos/usuarios/entidades/usuario.entidad';
import { Empleado } from '../../modulos/empleados/entidades/empleado.entidad';
import { Cliente } from '../../modulos/clientes/entidades/cliente.entidad';
import { Servicio } from '../../modulos/catalogo/entidades/servicio.entidad';
import { Combo } from '../../modulos/catalogo/entidades/combo.entidad';
import { Marca } from '../../modulos/inventario/entidades/marca.entidad';
import { Producto } from '../../modulos/inventario/entidades/producto.entidad';
import { StockSucursal } from '../../modulos/inventario/entidades/stock-sucursal.entidad';
import { ConfiguracionNegocio } from '../../modulos/configuracion-negocio/entidades/configuracion-negocio.entidad';
import { VALORES_POR_DEFECTO, CLAVES_CONFIGURACION } from '../../modulos/configuracion-negocio/claves-configuracion';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { CargoEmpleado, TipoHorario } from '../../comun/enumeraciones/empleado.enum';
import { EstadoCombo } from '../../comun/enumeraciones/agenda.enum';

config();

const CONTRASENA_DEMO = 'Barberia2026';

async function obtenerOCrear<T extends object>(
  gestor: EntityManager,
  entidad: new () => T,
  condicion: Partial<T>,
  datos: Partial<T>,
): Promise<T> {
  const repositorio = gestor.getRepository(entidad);
  const existente = await repositorio.findOne({ where: condicion as never });
  if (existente) {
    return existente;
  }
  return repositorio.save(repositorio.create({ ...condicion, ...datos } as never)) as Promise<T>;
}

async function crearUsuario(gestor: EntityManager, correo: string, nombreUsuario: string, nombreCompleto: string, rol: Rol, contrasena: string) {
  return obtenerOCrear(gestor, Usuario, { correo }, {
    nombreUsuario,
    nombreCompleto,
    rol,
    contrasenaHash: await bcrypt.hash(contrasena, 12),
    correoVerificado: true,
    consentimientoDatosEn: new Date(),
  });
}

async function sembrar(gestor: EntityManager) {
  for (const clave of CLAVES_CONFIGURACION) {
    await obtenerOCrear(gestor, ConfiguracionNegocio, { clave }, {
      valor: VALORES_POR_DEFECTO[clave].valor,
      descripcion: VALORES_POR_DEFECTO[clave].descripcion,
    });
  }

  const senkata = await obtenerOCrear(gestor, Sucursal, { nombre: 'Senkata' }, {
    direccion: 'Av. 6 de Marzo, zona Senkata, El Alto',
    telefono: '71500001',
  });
  const villaAdela = await obtenerOCrear(gestor, Sucursal, { nombre: 'Villa Adela' }, {
    direccion: 'Av. Bolivia, zona Villa Adela, El Alto',
    telefono: '71500002',
  });
  for (const sucursal of [senkata, villaAdela]) {
    for (let dia = 0; dia <= 6; dia++) {
      await obtenerOCrear(gestor, HorarioSucursal, { sucursalId: sucursal.id, diaSemana: dia }, {
        horaApertura: dia === 0 ? '10:00' : '09:00',
        horaCierre: dia === 0 ? '16:00' : '21:00',
      });
    }
  }

  await crearUsuario(
    gestor,
    process.env.ADMIN_CORREO ?? 'admin@royalbarber.bo',
    'admin',
    'Víctor Manolo Calle Sánchez',
    Rol.ADMINISTRADOR,
    process.env.ADMIN_CONTRASENA ?? 'Admin12345',
  );

  const personal = [
    { correo: 'encargado.senkata@royalbarber.bo', usuario: 'encargado.senkata', nombre: 'Marco Antonio Limachi', ci: '6000001 LP', sucursal: senkata, cargo: CargoEmpleado.ENCARGADO, horario: TipoHorario.COMPLETO },
    { correo: 'encargado.villaadela@royalbarber.bo', usuario: 'encargado.villaadela', nombre: 'Rodrigo Mamani Apaza', ci: '6000002 LP', sucursal: villaAdela, cargo: CargoEmpleado.ENCARGADO, horario: TipoHorario.COMPLETO },
    { correo: 'jose.quispe@royalbarber.bo', usuario: 'jose.quispe', nombre: 'José Luis Quispe', ci: '6000003 LP', sucursal: senkata, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.COMPLETO },
    { correo: 'daniel.condori@royalbarber.bo', usuario: 'daniel.condori', nombre: 'Daniel Condori Ticona', ci: '6000004 LP', sucursal: senkata, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.MEDIO_TIEMPO },
    { correo: 'kevin.choque@royalbarber.bo', usuario: 'kevin.choque', nombre: 'Kevin Choque Huanca', ci: '6000005 LP', sucursal: villaAdela, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.COMPLETO },
    { correo: 'brayan.poma@royalbarber.bo', usuario: 'brayan.poma', nombre: 'Brayan Poma Flores', ci: '6000006 LP', sucursal: villaAdela, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.FINES_SEMANA },
  ];
  for (const persona of personal) {
    const usuario = await crearUsuario(
      gestor,
      persona.correo,
      persona.usuario,
      persona.nombre,
      persona.cargo === CargoEmpleado.ENCARGADO ? Rol.ENCARGADO : Rol.BARBERO,
      CONTRASENA_DEMO,
    );
    await obtenerOCrear(gestor, Empleado, { ci: persona.ci }, {
      usuarioId: usuario.id,
      nombreCompleto: persona.nombre,
      telefono: '7' + persona.ci.slice(0, 7),
      sucursalId: persona.sucursal.id,
      cargo: persona.cargo,
      tipoHorario: persona.horario,
    });
  }

  const usuarioCliente = await crearUsuario(gestor, 'cliente@demo.bo', 'cliente.demo', 'Luis Fernández Choque', Rol.CLIENTE, CONTRASENA_DEMO);
  await obtenerOCrear(gestor, Cliente, { usuarioId: usuarioCliente.id }, {
    nombreCompleto: usuarioCliente.nombreCompleto,
    ci: '7000001 LP',
    telefono: '76500001',
    oficio: 'Comerciante',
  });

  const servicios = [
    { nombre: 'Corte clásico', categoria: 'Cortes', precio: 30, duracionMinutos: 30, usaProductos: false, descripcion: 'Corte tradicional con tijera y máquina' },
    { nombre: 'Corte degradado (fade)', categoria: 'Cortes', precio: 40, duracionMinutos: 45, usaProductos: false, descripcion: 'Degradado bajo, medio o alto con acabado a navaja' },
    { nombre: 'Perfilado de barba', categoria: 'Barba', precio: 25, duracionMinutos: 30, usaProductos: false, descripcion: 'Perfilado y delineado con navaja' },
    { nombre: 'Afeitado con toalla caliente', categoria: 'Barba', precio: 35, duracionMinutos: 30, usaProductos: true, descripcion: 'Afeitado clásico con productos premium' },
    { nombre: 'Tinte de cabello', categoria: 'Color', precio: 120, duracionMinutos: 90, usaProductos: true, descripcion: 'Coloración completa con productos profesionales' },
    { nombre: 'Tratamiento capilar', categoria: 'Tratamientos', precio: 80, duracionMinutos: 45, usaProductos: true, descripcion: 'Hidratación profunda del cuero cabelludo' },
    { nombre: 'Corte infantil', categoria: 'Cortes', precio: 25, duracionMinutos: 30, usaProductos: false, descripcion: 'Corte para niños hasta 12 años' },
  ];
  const registrados: Servicio[] = [];
  for (const servicio of servicios) {
    registrados.push(await obtenerOCrear(gestor, Servicio, { nombre: servicio.nombre }, servicio));
  }

  const repositorioCombos = gestor.getRepository(Combo);
  if (!(await repositorioCombos.findOne({ where: { nombre: 'Corte + Barba' } }))) {
    await repositorioCombos.save(
      repositorioCombos.create({
        nombre: 'Corte + Barba',
        descripcion: 'Corte degradado y perfilado de barba',
        porcentajeDescuento: 15,
        estado: EstadoCombo.ACTIVO,
        servicios: [registrados[1], registrados[2]],
      }),
    );
  }
  if (!(await repositorioCombos.findOne({ where: { nombre: 'Paquete Royal' } }))) {
    await repositorioCombos.save(
      repositorioCombos.create({
        nombre: 'Paquete Royal',
        descripcion: 'Corte, afeitado con toalla caliente y tratamiento capilar',
        porcentajeDescuento: 20,
        estado: EstadoCombo.ACTIVO,
        servicios: [registrados[1], registrados[3], registrados[5]],
      }),
    );
  }

  const marca = await obtenerOCrear(gestor, Marca, { nombre: 'OLEUNBEATY' }, {
    contacto: 'Representante regional',
    telefono: '72000000',
    correo: 'contacto@oleunbeaty.com',
    descripcion: 'Productos profesionales para cuidado capilar y barbería',
  });
  const productos = [
    { nombre: 'Cera mate 100g', codigo: 'OLE-CER-100', precioVenta: 65, costo: 40 },
    { nombre: 'Aceite para barba 30ml', codigo: 'OLE-ACE-030', precioVenta: 55, costo: 32 },
    { nombre: 'Shampoo anticaspa 250ml', codigo: 'OLE-SHA-250', precioVenta: 70, costo: 45 },
    { nombre: 'Tinte profesional negro', codigo: 'OLE-TIN-NEG', precioVenta: 90, costo: 60, controlaVencimiento: true },
  ];
  for (const datos of productos) {
    const producto = await obtenerOCrear(gestor, Producto, { codigo: datos.codigo }, { ...datos, marcaId: marca.id });
    for (const sucursal of [senkata, villaAdela]) {
      await obtenerOCrear(gestor, StockSucursal, { productoId: producto.id, sucursalId: sucursal.id }, { cantidad: 20, stockMinimo: 5 });
    }
  }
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
