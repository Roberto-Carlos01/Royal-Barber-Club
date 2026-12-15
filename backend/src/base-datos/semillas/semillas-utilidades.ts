import { EntityManager } from 'typeorm';
import { Usuario } from '../../modulos/usuarios/entidades/usuario.entidad';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import dayjs from 'dayjs';

export async function obtenerOCrear<T extends object>(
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

export async function crearUsuarioConHash(
  gestor: EntityManager,
  correo: string,
  nombreUsuario: string,
  nombreCompleto: string,
  rol: Rol,
  contrasenaHash: string,
  creadoEn?: Date,
): Promise<Usuario> {
  return obtenerOCrear(
    gestor,
    Usuario,
    { correo },
    {
      nombreUsuario,
      nombreCompleto,
      rol,
      contrasenaHash,
      correoVerificado: true,
      consentimientoDatosEn: creadoEn ?? new Date(),
      ...(creadoEn ? { creadoEn } : {}),
    },
  );
}

export function fechaEn(diasDesdeHoy: number, hora = 10, minuto = 0): Date {
  return dayjs().add(diasDesdeHoy, 'day').hour(hora).minute(minuto).second(0).millisecond(0).toDate();
}

export function fechaTexto(diasDesdeHoy: number): string {
  return dayjs().add(diasDesdeHoy, 'day').format('YYYY-MM-DD');
}

export function redondearMonto(valor: number): number {
  return Math.round(valor * 100) / 100;
}

export function codigoSeed(prefijo: string, indice: number): string {
  return `${prefijo}-SD-${String(indice).padStart(4, '0')}`;
}
