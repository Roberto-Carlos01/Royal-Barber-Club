import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { Rol } from '../../comun/enumeraciones/rol.enum';
import { ConfiguracionNegocioServicio } from './configuracion-negocio.servicio';
import { Publico } from '../../comun/decoradores/publico.decorador';

@ApiTags('Configuración')
@ApiBearerAuth()
@Controller('configuracion')
export class ConfiguracionNegocioControlador {
  constructor(private readonly servicio: ConfiguracionNegocioServicio) {}

  @Get()
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  listar() {
    return this.servicio.listar();
  }

  @Get('publica')
  @Publico()
  listarPublica() {
    return {
      porcentajeAdelanto: this.servicio.obtenerNumero('porcentajeAdelanto'),
      horasMinimasCancelacion: this.servicio.obtenerNumero('horasMinimasCancelacion'),
      minutosExpiracionReserva: this.servicio.obtenerNumero('minutosExpiracionReserva'),
      bolivianosPorPunto: this.servicio.obtenerNumero('bolivianosPorPunto'),
      valorPuntoBolivianos: this.servicio.obtenerNumero('valorPuntoBolivianos'),
    };
  }

  @Patch()
  @Roles(Rol.ADMINISTRADOR)
  @ApiBody({ schema: { type: 'object', additionalProperties: { type: 'string' } } })
  actualizar(@Body() valores: Record<string, string | number>) {
    return this.servicio.actualizar(valores);
  }
}
