import { EntityManager } from 'typeorm';
import { Cliente } from '../../modulos/clientes/entidades/cliente.entidad';
import { Asistencia } from '../../modulos/empleados/entidades/asistencia.entidad';
import { AusenciaEmpleado } from '../../modulos/empleados/entidades/ausencia-empleado.entidad';
import { Capacitacion } from '../../modulos/capacitaciones/entidades/capacitacion.entidad';
import { SeminarioMarca } from '../../modulos/inventario/entidades/seminario-marca.entidad';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { TipoAusencia, TipoCapacitacion } from '../../comun/enumeraciones/empleado.enum';
import { EstructuraSembrada } from './semilla-estructura';
import { crearUsuarioConHash, fechaEn, fechaTexto, obtenerOCrear } from './semillas-utilidades';

const NOMBRES_CLIENTES = [
  'Luis Fernández Choque', 'Carlos Mendoza Quispe', 'Juan Pablo Rojas', 'Andrés Felipe Torrez',
  'Miguel Ángel Apaza', 'Fernando Villarroel', 'Alejandro Gutiérrez', 'Gabriel Mamani Condori',
  'Roberto Carlos Huanca', 'Mauricio Chávez Flores', 'Sebastián Paz Morales', 'Rodrigo Limachi Soto',
  'Daniel Eduardo Nina', 'Cristian Javier Alanoca', 'Álvaro Ernesto Poma', 'Héctor Hugo Vargas',
  'Óscar Armando Cruz', 'Patricio Guzmán Aliaga', 'Raúl Fernando Callisaya', 'Sergio Alejandro Copa',
  'Victor Hugo Paredes', 'Eduardo Antonio Loza', 'Gonzalo Iván Tapia', 'Marcelo Fabián Arce',
  'Nicolás Mateo Zeballos', 'Diego Armando Salazar', 'Jorge Luis Velasco', 'Pablo César Herrera',
  'René Mauricio Morales', 'Fabián Andrés Blanco', 'Marco Antonio Yujra', 'Brayan Joel Condori',
  'Esteban Raúl Tarqui', 'Leonardo David Miranda', 'Julio César Carrillo', 'Samuel Ernesto Suárez',
  'Kevin Javier Bautista', 'Rafael Ignacio Montes', 'Adrián Gustavo Quisbert', 'Tomás Felipe Ochoa',
  'Emiliano José Álvarez', 'Iván Rodrigo Paco', 'César Augusto Terán', 'Wilmer Edwin Chávez',
  'Martín Alejandro León',
];

const OFICIOS = [
  'Comerciante', 'Ingeniero de sistemas', 'Arquitecto', 'Docente', 'Contador',
  'Estudiante universitario', 'Conductor', 'Diseñador gráfico', 'Abogado', 'Emprendedor',
];

export async function sembrarPersonasYFormacion(
  gestor: EntityManager,
  estructura: EstructuraSembrada,
  hashDemo: string,
): Promise<Cliente[]> {
  const { barberos, sucursales, marcas, encargados } = {
    barberos: estructura.barberos,
    sucursales: [estructura.senkata, estructura.villaAdela],
    marcas: estructura.marcas,
    encargados: estructura.encargados,
  };

  const repoClientes = gestor.getRepository(Cliente);
  const clientes: Cliente[] = [];

  // Cliente demo principal (con cuenta)
  const usuarioDemo = await crearUsuarioConHash(
    gestor,
    'cliente@demo.bo',
    'cliente.demo',
    NOMBRES_CLIENTES[0],
    Rol.CLIENTE,
    hashDemo,
    fechaEn(-60, 10, 0),
  );
  const clienteDemo = await obtenerOCrear(gestor, Cliente, { usuarioId: usuarioDemo.id }, {
    nombreCompleto: usuarioDemo.nombreCompleto,
    ci: '7000001 LP',
    telefono: '76500001',
    oficio: 'Comerciante',
    barberoPreferidoId: barberos[0].id,
    creadoEn: fechaEn(-60, 10, 0),
  });
  clientes.push(clienteDemo);

  // 44 clientes adicionales (31 con cuenta, 13 walk-in sin cuenta)
  for (let i = 1; i < NOMBRES_CLIENTES.length; i++) {
    const nombre = NOMBRES_CLIENTES[i];
    const ci = `7000${String(i + 1).padStart(3, '0')} LP`;
    const diasAtras = -Math.max(1, 58 - i);
    const fechaAlta = fechaEn(diasAtras, 9 + (i % 8), 15);
    const barberoPref = barberos[i % barberos.length];

    if (i <= 31) {
      const slug = nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .split(' ')
        .slice(0, 2)
        .join('.');
      const username = `${slug}.${i}`;
      const usuario = await crearUsuarioConHash(
        gestor,
        `cliente.${i}@royalbarber.bo`,
        username,
        nombre,
        Rol.CLIENTE,
        hashDemo,
        fechaAlta,
      );
      clientes.push(
        await obtenerOCrear(gestor, Cliente, { usuarioId: usuario.id }, {
          nombreCompleto: nombre,
          ci,
          telefono: `7650${String(i + 10).padStart(4, '0')}`,
          oficio: OFICIOS[i % OFICIOS.length],
          barberoPreferidoId: barberoPref.id,
          creadoEn: fechaAlta,
        }),
      );
    } else {
      clientes.push(
        await obtenerOCrear(gestor, Cliente, { ci }, {
          usuarioId: null,
          nombreCompleto: nombre,
          ci,
          telefono: `7750${String(i + 10).padStart(4, '0')}`,
          oficio: OFICIOS[i % OFICIOS.length],
          barberoPreferidoId: barberoPref.id,
          creadoEn: fechaAlta,
        }),
      );
    }
  }

  // Asistencias históricas (70+ registros en los últimos 30 días)
  const repoAsistencias = gestor.getRepository(Asistencia);
  const todosEmpleados = [...encargados, ...barberos];
  if ((await repoAsistencias.count()) < 30) {
    for (let dia = -28; dia <= -1; dia++) {
      const fechaStr = fechaTexto(dia);
      for (let idx = 0; idx < todosEmpleados.length; idx++) {
        // Simula días libres intercalados para realismo
        if ((idx + Math.abs(dia)) % 4 === 0) continue;
        const emp = todosEmpleados[idx];
        const existe = await repoAsistencias.findOne({ where: { empleadoId: emp.id, fecha: fechaStr } });
        if (!existe) {
          await repoAsistencias.save(
            repoAsistencias.create({
              empleadoId: emp.id,
              fecha: fechaStr,
              horaIngreso: fechaEn(dia, 8, 50 + (idx % 10)),
              horaSalida: fechaEn(dia, 19, 30 + (idx % 25)),
            }),
          );
        }
      }
    }
  }

  // Ausencias (14 registros)
  const repoAusencias = gestor.getRepository(AusenciaEmpleado);
  if ((await repoAusencias.count()) < 10) {
    const tiposAusencia = [TipoAusencia.PERMISO, TipoAusencia.DIA_LIBRE, TipoAusencia.VACACIONES];
    const motivos = ['Trámite personal', 'Descanso semanal', 'Cita médica', 'Vacaciones programadas'];
    for (let i = 0; i < 14; i++) {
      const emp = barberos[i % barberos.length];
      const inicioOffset = i < 10 ? -(28 - i * 2) : i - 6;
      await repoAusencias.save(
        repoAusencias.create({
          empleadoId: emp.id,
          tipo: tiposAusencia[i % tiposAusencia.length],
          fechaInicio: fechaTexto(inicioOffset),
          fechaFin: fechaTexto(inicioOffset + (i % 3 === 2 ? 2 : 0)),
          motivo: motivos[i % motivos.length],
          aprobadoPorId: estructura.admin.id,
        }),
      );
    }
  }

  // Capacitaciones y reuniones (30 registros con asistentes)
  const repoCapacitaciones = gestor.getRepository(Capacitacion);
  if ((await repoCapacitaciones.count()) < 30) {
    const tematicas = [
      'Técnicas avanzadas de Skin Fade', 'Colorimetría masculina y matizado', 'Atención y experiencia al cliente',
      'Manejo de navaja y ritual toalla caliente', 'Protocolo de bioseguridad e higiene', 'Estilizado con ceras y pomadas',
      'Diseño geométrico y perfilado de barba', 'Reunión mensual de metas por sucursal', 'Tendencias 2026 en cortes texturizados',
      'Asesoría de imagen según tipo de rostro',
    ];
    for (let i = 0; i < 30; i++) {
      const sucursal = sucursales[i % 2];
      const marca = marcas[i % marcas.length];
      const esReunion = i % 5 === 4;
      const asistentesSucursal = barberos.filter((b) => b.sucursalId === sucursal.id).slice(0, 3);
      const offsetDias = i < 22 ? -(44 - i * 2) : (i - 21) * 2;
      await repoCapacitaciones.save(
        repoCapacitaciones.create({
          tipo: esReunion ? TipoCapacitacion.REUNION : TipoCapacitacion.CAPACITACION,
          tematica: `${tematicas[i % tematicas.length]} #${i + 1}`,
          fecha: fechaTexto(offsetDias),
          horaInicio: '08:00',
          horaFin: '09:00',
          lugar: `Sucursal ${sucursal.nombre}`,
          instructor: esReunion ? encargados[i % 2].nombreCompleto : `Master ${marca.contacto ?? marca.nombre}`,
          sucursalId: sucursal.id,
          marcaId: esReunion ? null : marca.id,
          bloquearAgenda: i >= 22,
          asistentes: asistentesSucursal,
        }),
      );
    }
  }

  // Seminarios de marca (32 seminarios)
  const repoSeminarios = gestor.getRepository(SeminarioMarca);
  if ((await repoSeminarios.count()) < 30) {
    const titulos = [
      'Seminario de Cuidados Capilares', 'Workshop de Barbería Clásica', 'Lanzamiento Línea Profesional',
      'Masterclass de Pomadas y Texturas', 'Curso de Afeitado Tradicional', 'Tendencias en Coloración',
    ];
    for (let i = 0; i < 32; i++) {
      const marca = marcas[i % marcas.length];
      const offsetDias = i < 24 ? -(50 - i * 2) : (i - 23) * 3;
      await repoSeminarios.save(
        repoSeminarios.create({
          marcaId: marca.id,
          titulo: `${titulos[i % titulos.length]} — ${marca.nombre} (${i + 1})`,
          fecha: fechaTexto(offsetDias),
          descripcion: `Jornada práctica con demostración de productos ${marca.nombre} para el equipo.`,
        }),
      );
    }
  }

  return clientes;
}
