import { Module } from '@nestjs/common';
import { ReportesServicio } from './reportes.servicio';
import { ReportesControlador } from './reportes.controlador';

@Module({
  controllers: [ReportesControlador],
  providers: [ReportesServicio],
})
export class ReportesModule {}
