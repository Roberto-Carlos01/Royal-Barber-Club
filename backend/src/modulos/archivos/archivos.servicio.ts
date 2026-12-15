import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { extname, join } from 'path';

const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANO_MAXIMO = 3 * 1024 * 1024;

@Injectable()
export class ArchivosServicio {
  private readonly directorio: string;

  constructor(configuracion: ConfigService) {
    this.directorio = configuracion.get<string>('DIRECTORIO_ARCHIVOS', 'uploads');
  }

  async guardarImagen(archivo: Express.Multer.File | undefined, carpeta: string): Promise<string> {
    if (!archivo) {
      throw new BadRequestException('Debe adjuntar un archivo');
    }
    if (!TIPOS_PERMITIDOS.includes(archivo.mimetype)) {
      throw new BadRequestException('Solo se permiten imágenes JPG, PNG o WEBP');
    }
    if (archivo.size > TAMANO_MAXIMO) {
      throw new BadRequestException('La imagen no debe superar los 3 MB');
    }
    const destino = join(process.cwd(), this.directorio, carpeta);
    await fs.mkdir(destino, { recursive: true });
    const nombre = `${randomUUID()}${extname(archivo.originalname).toLowerCase() || '.jpg'}`;
    await fs.writeFile(join(destino, nombre), archivo.buffer);
    return `/archivos/${carpeta}/${nombre}`;
  }

  async eliminar(url: string | null | undefined) {
    if (!url?.startsWith('/archivos/')) {
      return;
    }
    const ruta = join(process.cwd(), this.directorio, url.replace('/archivos/', ''));
    await fs.rm(ruta, { force: true });
  }
}
