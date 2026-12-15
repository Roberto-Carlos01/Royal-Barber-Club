import { EntityManager } from 'typeorm';
import { Sucursal } from '../../modulos/sucursales/entidades/sucursal.entidad';
import { HorarioSucursal } from '../../modulos/sucursales/entidades/horario-sucursal.entidad';
import { Usuario } from '../../modulos/usuarios/entidades/usuario.entidad';
import { Empleado } from '../../modulos/empleados/entidades/empleado.entidad';
import { TurnoEmpleado } from '../../modulos/empleados/entidades/turno-empleado.entidad';
import { Servicio } from '../../modulos/catalogo/entidades/servicio.entidad';
import { Combo } from '../../modulos/catalogo/entidades/combo.entidad';
import { Marca } from '../../modulos/inventario/entidades/marca.entidad';
import { Producto } from '../../modulos/inventario/entidades/producto.entidad';
import { ConfiguracionNegocio } from '../../modulos/configuracion-negocio/entidades/configuracion-negocio.entidad';
import { CLAVES_CONFIGURACION, VALORES_POR_DEFECTO } from '../../modulos/configuracion-negocio/claves-configuracion';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { CargoEmpleado, TipoHorario } from '../../comun/enumeraciones/empleado.enum';
import { EstadoCombo } from '../../comun/enumeraciones/agenda.enum';
import { crearUsuarioConHash, obtenerOCrear } from './semillas-utilidades';

export interface EstructuraSembrada {
  admin: Usuario;
  senkata: Sucursal;
  villaAdela: Sucursal;
  encargados: Empleado[];
  barberos: Empleado[];
  servicios: Servicio[];
  combos: Combo[];
  marcas: Marca[];
  productos: Producto[];
}

export async function sembrarEstructura(
  gestor: EntityManager,
  hashAdmin: string,
  hashDemo: string,
): Promise<EstructuraSembrada> {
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

  // Se mantiene únicamente un usuario Administrador (sin crear más administradores)
  const admin = await crearUsuarioConHash(
    gestor,
    process.env.ADMIN_CORREO ?? 'admin@royalbarber.bo',
    'admin',
    'Víctor Manolo Calle Sánchez',
    Rol.ADMINISTRADOR,
    hashAdmin,
  );

  const personalDatos = [
    { correo: 'encargado.senkata@royalbarber.bo', usuario: 'encargado.senkata', nombre: 'Marco Antonio Limachi', ci: '6000001 LP', sucursal: senkata, cargo: CargoEmpleado.ENCARGADO, horario: TipoHorario.COMPLETO },
    { correo: 'encargado.villaadela@royalbarber.bo', usuario: 'encargado.villaadela', nombre: 'Rodrigo Mamani Apaza', ci: '6000002 LP', sucursal: villaAdela, cargo: CargoEmpleado.ENCARGADO, horario: TipoHorario.COMPLETO },
    { correo: 'jose.quispe@royalbarber.bo', usuario: 'jose.quispe', nombre: 'José Luis Quispe', ci: '6000003 LP', sucursal: senkata, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.COMPLETO },
    { correo: 'daniel.condori@royalbarber.bo', usuario: 'daniel.condori', nombre: 'Daniel Condori Ticona', ci: '6000004 LP', sucursal: senkata, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.MEDIO_TIEMPO },
    { correo: 'kevin.choque@royalbarber.bo', usuario: 'kevin.choque', nombre: 'Kevin Choque Huanca', ci: '6000005 LP', sucursal: villaAdela, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.COMPLETO },
    { correo: 'brayan.poma@royalbarber.bo', usuario: 'brayan.poma', nombre: 'Brayan Poma Flores', ci: '6000006 LP', sucursal: villaAdela, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.FINES_SEMANA },
    { correo: 'diego.ticona@royalbarber.bo', usuario: 'diego.ticona', nombre: 'Diego Fernando Ticona', ci: '6000007 LP', sucursal: senkata, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.COMPLETO },
    { correo: 'ivan.callisaya@royalbarber.bo', usuario: 'ivan.callisaya', nombre: 'Iván Callisaya Mendoza', ci: '6000008 LP', sucursal: senkata, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.COMPLETO },
    { correo: 'alex.huanca@royalbarber.bo', usuario: 'alex.huanca', nombre: 'Alexander Huanca Nina', ci: '6000009 LP', sucursal: senkata, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.MEDIO_TIEMPO },
    { correo: 'cristian.vargas@royalbarber.bo', usuario: 'cristian.vargas', nombre: 'Cristian Vargas Quispe', ci: '6000010 LP', sucursal: villaAdela, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.COMPLETO },
    { correo: 'sergio.copa@royalbarber.bo', usuario: 'sergio.copa', nombre: 'Sergio Copa Laura', ci: '6000011 LP', sucursal: villaAdela, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.COMPLETO },
    { correo: 'mateo.alanoca@royalbarber.bo', usuario: 'mateo.alanoca', nombre: 'Mateo Alanoca Ramos', ci: '6000012 LP', sucursal: villaAdela, cargo: CargoEmpleado.BARBERO, horario: TipoHorario.MEDIO_TIEMPO },
  ];

  const encargados: Empleado[] = [];
  const barberos: Empleado[] = [];
  const repoTurnos = gestor.getRepository(TurnoEmpleado);

  for (const persona of personalDatos) {
    const usuario = await crearUsuarioConHash(
      gestor,
      persona.correo,
      persona.usuario,
      persona.nombre,
      persona.cargo === CargoEmpleado.ENCARGADO ? Rol.ENCARGADO : Rol.BARBERO,
      hashDemo,
    );
    const empleado = await obtenerOCrear(gestor, Empleado, { ci: persona.ci }, {
      usuarioId: usuario.id,
      nombreCompleto: persona.nombre,
      telefono: '7' + persona.ci.slice(0, 7),
      sucursalId: persona.sucursal.id,
      cargo: persona.cargo,
      tipoHorario: persona.horario,
    });
    if ((await repoTurnos.count({ where: { empleadoId: empleado.id } })) === 0) {
      const dias = persona.horario === TipoHorario.FINES_SEMANA ? [5, 6, 0] : [1, 2, 3, 4, 5, 6];
      const horaInicio = persona.horario === TipoHorario.MEDIO_TIEMPO ? '14:00' : '09:00';
      const horaFin = persona.horario === TipoHorario.MEDIO_TIEMPO ? '20:30' : '20:00';
      await repoTurnos.save(
        dias.map((diaSemana) =>
          repoTurnos.create({
            empleadoId: empleado.id,
            diaSemana,
            horaInicio: diaSemana === 0 ? '10:00' : horaInicio,
            horaFin: diaSemana === 0 ? '16:00' : horaFin,
          }),
        ),
      );
    }
    if (persona.cargo === CargoEmpleado.ENCARGADO) {
      encargados.push(empleado);
    } else {
      barberos.push(empleado);
    }
  }

  const serviciosDatos = [
    { nombre: 'Corte clásico', categoria: 'Cortes', precio: 30, duracionMinutos: 30, usaProductos: false, descripcion: 'Corte tradicional con tijera y máquina' },
    { nombre: 'Corte degradado (fade)', categoria: 'Cortes', precio: 40, duracionMinutos: 45, usaProductos: false, descripcion: 'Degradado bajo, medio o alto con acabado a navaja' },
    { nombre: 'Perfilado de barba', categoria: 'Barba', precio: 25, duracionMinutos: 30, usaProductos: false, descripcion: 'Perfilado y delineado con navaja' },
    { nombre: 'Afeitado con toalla caliente', categoria: 'Barba', precio: 35, duracionMinutos: 30, usaProductos: true, descripcion: 'Afeitado clásico con productos premium' },
    { nombre: 'Tinte de cabello', categoria: 'Color', precio: 120, duracionMinutos: 90, usaProductos: true, descripcion: 'Coloración completa con productos profesionales' },
    { nombre: 'Tratamiento capilar', categoria: 'Tratamientos', precio: 80, duracionMinutos: 45, usaProductos: true, descripcion: 'Hidratación profunda del cuero cabelludo' },
    { nombre: 'Corte infantil', categoria: 'Cortes', precio: 25, duracionMinutos: 30, usaProductos: false, descripcion: 'Corte para niños hasta 12 años' },
    { nombre: 'Corte texturizado moderno', categoria: 'Cortes', precio: 45, duracionMinutos: 45, usaProductos: true, descripcion: 'Texturizado a tijera con styling mate profesional' },
    { nombre: 'Ritual de barba premium', categoria: 'Barba', precio: 50, duracionMinutos: 45, usaProductos: true, descripcion: 'Exfoliación facial, vapor, aceites esenciales y perfilado' },
    { nombre: 'Limpieza facial carbón activo', categoria: 'Tratamientos', precio: 65, duracionMinutos: 40, usaProductos: true, descripcion: 'Mascarilla purificante e hidratación facial' },
    { nombre: 'Diseño de cejas con navaja', categoria: 'Barba', precio: 15, duracionMinutos: 15, usaProductos: false, descripcion: 'Limpieza y definición natural de cejas' },
    { nombre: 'Matizado de canas', categoria: 'Color', precio: 90, duracionMinutos: 60, usaProductos: true, descripcion: 'Cobertura natural progresiva para barba y cabello' },
  ];

  const servicios: Servicio[] = [];
  for (const s of serviciosDatos) {
    servicios.push(await obtenerOCrear(gestor, Servicio, { nombre: s.nombre }, s));
  }

  const repoCombos = gestor.getRepository(Combo);
  const combosDefinicion = [
    { nombre: 'Corte + Barba', descripcion: 'Corte degradado y perfilado de barba', porcentajeDescuento: 15, servicios: [servicios[1], servicios[2]] },
    { nombre: 'Paquete Royal', descripcion: 'Corte, afeitado con toalla caliente y tratamiento capilar', porcentajeDescuento: 20, servicios: [servicios[1], servicios[3], servicios[5]] },
    { nombre: 'Dúo Ejecutivo', descripcion: 'Corte texturizado moderno y ritual de barba premium', porcentajeDescuento: 15, servicios: [servicios[7], servicios[8]] },
    { nombre: 'Renovación Completa', descripcion: 'Corte clásico, limpieza facial carbón activo y perfilado', porcentajeDescuento: 18, servicios: [servicios[0], servicios[9], servicios[2]] },
  ];
  const combos: Combo[] = [];
  for (const c of combosDefinicion) {
    let combo = await repoCombos.findOne({ where: { nombre: c.nombre } });
    if (!combo) {
      combo = await repoCombos.save(
        repoCombos.create({
          nombre: c.nombre,
          descripcion: c.descripcion,
          porcentajeDescuento: c.porcentajeDescuento,
          estado: EstadoCombo.ACTIVO,
          servicios: c.servicios,
        }),
      );
    }
    combos.push(combo);
  }

  const marcasDatos = [
    { nombre: 'OLEUNBEATY', contacto: 'Representante regional', telefono: '72000000', correo: 'contacto@oleunbeaty.com', descripcion: 'Productos profesionales para cuidado capilar y barbería' },
    { nombre: 'NISHMAN PRO', contacto: 'Carlos Gutiérrez', telefono: '72000101', correo: 'ventas@nishman.bo', descripcion: 'Ceras mate, geles y lociones post-afeitado' },
    { nombre: 'AMERICAN CREW', contacto: 'Distribuidora Andina', telefono: '72000102', correo: 'andina@americancrew.bo', descripcion: 'Línea clásica masculina de cabello y barba' },
    { nombre: 'BARBA BRAVA BO', contacto: 'Rodrigo Paz', telefono: '72000103', correo: 'hola@barbabrava.bo', descripcion: 'Aceites orgánicos, bálsamos y jabones artesanales' },
    { nombre: 'REUZEL HOLLAND', contacto: 'Importadora Sur', telefono: '72000104', correo: 'sur@reuzel.bo', descripcion: 'Pomadas clásicas de alta fijación y tónicos' },
  ];
  const marcas: Marca[] = [];
  for (const m of marcasDatos) {
    marcas.push(await obtenerOCrear(gestor, Marca, { nombre: m.nombre }, m));
  }

  const productosDatos = [
    { nombre: 'Cera mate 100g', codigo: 'OLE-CER-100', precioVenta: 65, costo: 40, marcaIdx: 0, controlaVencimiento: false },
    { nombre: 'Aceite para barba 30ml', codigo: 'OLE-ACE-030', precioVenta: 55, costo: 32, marcaIdx: 0, controlaVencimiento: false },
    { nombre: 'Shampoo anticaspa 250ml', codigo: 'OLE-SHA-250', precioVenta: 70, costo: 45, marcaIdx: 0, controlaVencimiento: true },
    { nombre: 'Tinte profesional negro', codigo: 'OLE-TIN-NEG', precioVenta: 90, costo: 60, marcaIdx: 0, controlaVencimiento: true },
    { nombre: 'Polvo voluminizador 20g', codigo: 'NIS-POL-020', precioVenta: 75, costo: 48, marcaIdx: 1, controlaVencimiento: false },
    { nombre: 'Cera telaraña 150ml', codigo: 'NIS-CER-150', precioVenta: 85, costo: 52, marcaIdx: 1, controlaVencimiento: false },
    { nombre: 'After shave cologne 400ml', codigo: 'NIS-AFT-400', precioVenta: 95, costo: 58, marcaIdx: 1, controlaVencimiento: true },
    { nombre: 'Spray fijador fuerte 300ml', codigo: 'NIS-SPR-300', precioVenta: 80, costo: 50, marcaIdx: 1, controlaVencimiento: false },
    { nombre: 'Fiber pomada moldeadora 85g', codigo: 'AMC-FIB-085', precioVenta: 110, costo: 70, marcaIdx: 2, controlaVencimiento: false },
    { nombre: 'Shampoo diario 3 en 1 250ml', codigo: 'AMC-SHA-250', precioVenta: 98, costo: 62, marcaIdx: 2, controlaVencimiento: true },
    { nombre: 'Crema de afeitado ultra 150ml', codigo: 'AMC-AFE-150', precioVenta: 88, costo: 55, marcaIdx: 2, controlaVencimiento: true },
    { nombre: 'Bálsamo hidratante barba 60g', codigo: 'BBB-BAL-060', precioVenta: 68, costo: 38, marcaIdx: 3, controlaVencimiento: true },
    { nombre: 'Jabón exfoliante carbón 100g', codigo: 'BBB-JAB-100', precioVenta: 45, costo: 24, marcaIdx: 3, controlaVencimiento: false },
    { nombre: 'Aceite sándalo barba 50ml', codigo: 'BBB-ACE-050', precioVenta: 78, costo: 44, marcaIdx: 3, controlaVencimiento: true },
    { nombre: 'Pomada fibra azul 113g', codigo: 'REU-AZU-113', precioVenta: 120, costo: 76, marcaIdx: 4, controlaVencimiento: false },
    { nombre: 'Pomada matte clay 113g', codigo: 'REU-MAT-113', precioVenta: 125, costo: 78, marcaIdx: 4, controlaVencimiento: false },
    { nombre: 'Tónico grooming refrescante', codigo: 'REU-TON-350', precioVenta: 105, costo: 66, marcaIdx: 4, controlaVencimiento: true },
    { nombre: 'Loción facial calmante', codigo: 'OLE-LOC-120', precioVenta: 72, costo: 42, marcaIdx: 0, controlaVencimiento: true },
  ];

  const productos: Producto[] = [];
  for (const p of productosDatos) {
    productos.push(
      await obtenerOCrear(gestor, Producto, { codigo: p.codigo }, {
        nombre: p.nombre,
        codigo: p.codigo,
        precioVenta: p.precioVenta,
        costo: p.costo,
        controlaVencimiento: p.controlaVencimiento,
        marcaId: marcas[p.marcaIdx].id,
      }),
    );
  }

  return { admin, senkata, villaAdela, encargados, barberos, servicios, combos, marcas, productos };
}
