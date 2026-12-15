import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';
import { Cliente } from './entidades/cliente.entidad';
import { MovimientoPuntos } from './entidades/movimiento-puntos.entidad';
import { Atencion } from '../atenciones/entidades/atencion.entidad';
import { Cita } from '../citas/entidades/cita.entidad';
import { ActualizarClienteDto, ActualizarPerfilClienteDto, CrearClienteDto, FiltroClientesDto } from './dto/cliente.dto';
import { ArchivosServicio } from '../archivos/archivos.servicio';
import { UsuariosServicio } from '../usuarios/usuarios.servicio';
import { PaginacionDto, calcularSalto } from '../../comun/dto/paginacion.dto';
import { paginar } from '../../comun/dto/respuesta-paginada';

@Injectable()
export class ClientesServicio {
  constructor(
    @InjectRepository(Cliente)
    private readonly repositorio: Repository<Cliente>,
    @InjectRepository(Atencion)
    private readonly atenciones: Repository<Atencion>,
    private readonly archivos: ArchivosServicio,
    private readonly usuarios: UsuariosServicio,
    private readonly fuenteDatos: DataSource,
  ) {}

  async listar(filtro: FiltroClientesDto) {
    const consulta = this.repositorio
      .createQueryBuilder('cliente')
      .leftJoinAndSelect('cliente.usuario', 'usuario')
      .leftJoinAndSelect('cliente.barberoPreferido', 'barberoPreferido')
      .orderBy('cliente.nombreCompleto', 'ASC')
      .skip(calcularSalto(filtro))
      .take(filtro.limite);
    if (filtro.buscar) {
      const buscar = `%${filtro.buscar.trim()}%`;
      consulta.andWhere(
        new Brackets((condicion) =>
          condicion
            .where('cliente.nombreCompleto ILIKE :buscar', { buscar })
            .orWhere('cliente.ci ILIKE :buscar', { buscar })
            .orWhere('cliente.telefono ILIKE :buscar', { buscar })
            .orWhere('usuario.nombreUsuario ILIKE :buscar', { buscar }),
        ),
      );
    }
    if (filtro.soloFrecuentes) {
      consulta.andWhere('cliente.esFrecuente = true');
    }
    const [datos, total] = await consulta.getManyAndCount();
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async obtener(id: string) {
    const cliente = await this.repositorio.findOne({
      where: { id },
      relations: { usuario: true, barberoPreferido: true },
    });
    if (!cliente) {
      throw new NotFoundException('Cliente no encontrado');
    }
    return cliente;
  }

  async obtenerPorUsuario(usuarioId: string) {
    const cliente = await this.repositorio.findOne({
      where: { usuarioId },
      relations: { usuario: true, barberoPreferido: true },
    });
    if (!cliente) {
      throw new NotFoundException('Perfil de cliente no encontrado');
    }
    return cliente;
  }

  crear(dto: CrearClienteDto) {
    return this.repositorio.save(this.repositorio.create(dto));
  }

  async actualizar(id: string, dto: ActualizarClienteDto | ActualizarPerfilClienteDto) {
    const cliente = await this.obtener(id);
    if (Object.keys(dto).length > 0) {
      await this.repositorio.update(id, dto);
    }
    if (dto.nombreCompleto && cliente.usuarioId) {
      await this.usuarios.actualizarDatos(cliente.usuarioId, { nombreCompleto: dto.nombreCompleto });
    }
    return this.obtener(id);
  }

  async eliminar(id: string) {
    await this.obtener(id);
    await this.repositorio.softDelete(id);
    return { mensaje: 'Cliente eliminado' };
  }

  async actualizarFoto(id: string, archivo: Express.Multer.File | undefined) {
    const cliente = await this.obtener(id);
    const url = await this.archivos.guardarImagen(archivo, 'clientes');
    await this.archivos.eliminar(cliente.fotoUrl);
    cliente.fotoUrl = url;
    return this.repositorio.save(cliente);
  }

  async historial(clienteId: string, filtro: PaginacionDto) {
    const [atenciones, total] = await this.atenciones.findAndCount({
      where: { clienteId },
      relations: { detallesServicio: true, barbero: true, sucursal: true, valoracion: true },
      order: { inicio: 'DESC' },
      skip: calcularSalto(filtro),
      take: filtro.limite,
    });
    const datos = atenciones.map((atencion) => ({
      id: atencion.id,
      fecha: atencion.inicio,
      estado: atencion.estado,
      sucursal: atencion.sucursal?.nombre,
      barbero: atencion.barbero?.nombreCompleto,
      servicios: atencion.detallesServicio.map((detalle) => ({ nombre: detalle.nombre, precio: detalle.precioUnitario })),
      subtotal: atencion.subtotal,
      descuento: atencion.descuento,
      total: atencion.total,
      detalles: atencion.detalles,
      puntuacion: atencion.valoracion?.puntuacion ?? null,
      comentario: atencion.valoracion?.comentario ?? null,
      puedeValorar: !atencion.valoracion && atencion.estado !== 'EN_CURSO',
    }));
    return paginar(datos, total, filtro.pagina, filtro.limite);
  }

  async exportarDatos(usuarioId: string) {
    const cliente = await this.obtenerPorUsuario(usuarioId);
    const [atenciones, citas, movimientos] = await Promise.all([
      this.atenciones.find({ where: { clienteId: cliente.id }, relations: { detallesServicio: true } }),
      this.fuenteDatos.getRepository(Cita).find({ where: { clienteId: cliente.id }, relations: { detallesServicio: true } }),
      this.fuenteDatos.getRepository(MovimientoPuntos).find({ where: { clienteId: cliente.id } }),
    ]);
    return {
      generadoEn: new Date().toISOString(),
      perfil: cliente,
      citas,
      atenciones,
      movimientosPuntos: movimientos,
    };
  }

  async eliminarCuenta(usuarioId: string) {
    const cliente = await this.obtenerPorUsuario(usuarioId);
    await this.fuenteDatos.transaction(async (gestor) => {
      await gestor.getRepository(Cliente).update(cliente.id, {
        nombreCompleto: 'Cliente anónimo',
        ci: null,
        telefono: null,
        oficio: null,
        fechaNacimiento: null,
        fotoUrl: null,
        usuarioId: null,
        aceptaPromociones: false,
      });
      await this.usuarios.anonimizar(usuarioId, gestor);
    });
    await this.archivos.eliminar(cliente.fotoUrl);
    return { mensaje: 'Tu cuenta y tus datos personales fueron eliminados' };
  }
}
