import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfiguracionNegocio } from './entidades/configuracion-negocio.entidad';
import { CLAVES_CONFIGURACION, ClaveConfiguracion, VALORES_POR_DEFECTO } from './claves-configuracion';

@Injectable()
export class ConfiguracionNegocioServicio implements OnModuleInit {
  private cache = new Map<string, string>();

  constructor(
    @InjectRepository(ConfiguracionNegocio)
    private readonly repositorio: Repository<ConfiguracionNegocio>,
  ) {}

  async onModuleInit() {
    try {
      await this.recargar();
    } catch {
      this.cache.clear();
    }
  }

  async recargar() {
    const registros = await this.repositorio.find();
    this.cache = new Map(registros.map((registro) => [registro.clave, registro.valor]));
  }

  obtenerTexto(clave: ClaveConfiguracion): string {
    return this.cache.get(clave) ?? VALORES_POR_DEFECTO[clave].valor;
  }

  obtenerNumero(clave: ClaveConfiguracion): number {
    return Number(this.obtenerTexto(clave));
  }

  listar() {
    return CLAVES_CONFIGURACION.map((clave) => ({
      clave,
      valor: this.obtenerTexto(clave),
      descripcion: VALORES_POR_DEFECTO[clave].descripcion,
    }));
  }

  async actualizar(valores: Record<string, string | number>) {
    const claves = Object.keys(valores);
    const invalidas = claves.filter((clave) => !CLAVES_CONFIGURACION.includes(clave as ClaveConfiguracion));
    if (invalidas.length > 0) {
      throw new BadRequestException(`Claves de configuración no válidas: ${invalidas.join(', ')}`);
    }
    for (const clave of claves) {
      const valor = String(valores[clave]);
      const existente = await this.repositorio.findOne({ where: { clave } });
      if (existente) {
        existente.valor = valor;
        await this.repositorio.save(existente);
      } else {
        await this.repositorio.save(
          this.repositorio.create({
            clave,
            valor,
            descripcion: VALORES_POR_DEFECTO[clave as ClaveConfiguracion].descripcion,
          }),
        );
      }
    }
    await this.recargar();
    return this.listar();
  }
}
