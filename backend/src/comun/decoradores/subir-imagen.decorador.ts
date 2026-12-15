import { applyDecorators, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';

export function SubirImagen(campo = 'archivo') {
  return applyDecorators(
    UseInterceptors(FileInterceptor(campo, { limits: { fileSize: 3 * 1024 * 1024 } })),
    ApiConsumes('multipart/form-data'),
    ApiBody({ schema: { type: 'object', properties: { [campo]: { type: 'string', format: 'binary' } } } }),
  );
}
