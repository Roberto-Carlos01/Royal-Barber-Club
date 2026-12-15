import { Global, Module } from '@nestjs/common';
import { ArchivosServicio } from './archivos.servicio';

@Global()
@Module({
  providers: [ArchivosServicio],
  exports: [ArchivosServicio],
})
export class ArchivosModule {}
