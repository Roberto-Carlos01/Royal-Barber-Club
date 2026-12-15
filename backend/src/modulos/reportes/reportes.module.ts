import { Module } from '@nestjs/common';
import { ReportesServicio } from './reportes.servicio';
import { ReportesControlador } from './reportes.controlador';
import { GeneradorPdfServicio } from './generador-pdf.servicio';

@Module({
  controllers: [ReportesControlador],
  providers: [ReportesServicio, GeneradorPdfServicio],
})
export class ReportesModule {}
