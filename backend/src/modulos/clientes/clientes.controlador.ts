import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UploadedFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { Roles } from '../../comun/decoradores/roles.decorador';
import { SubirImagen } from '../../comun/decoradores/subir-imagen.decorador';
import { Rol, ROLES_INTERNOS } from '../../comun/enumeraciones/rol.enum';
import { PaginacionDto } from '../../comun/dto/paginacion.dto';
import { ClientesServicio } from './clientes.servicio';
import { FidelidadServicio } from './fidelidad.servicio';
import { ActualizarClienteDto, CanjearPuntosDto, CrearClienteDto, FiltroClientesDto } from './dto/cliente.dto';

@ApiTags('Clientes')
@ApiBearerAuth()
@Roles(...ROLES_INTERNOS)
@Controller('clientes')
export class ClientesControlador {
  constructor(
    private readonly servicio: ClientesServicio,
    private readonly fidelidad: FidelidadServicio,
    private readonly fuenteDatos: DataSource,
  ) {}

  @Get()
  listar(@Query() filtro: FiltroClientesDto) {
    return this.servicio.listar(filtro);
  }

  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.obtener(id);
  }

  @Post()
  crear(@Body() dto: CrearClienteDto) {
    return this.servicio.crear(dto);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Patch(':id')
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarClienteDto) {
    return this.servicio.actualizar(id, dto);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Delete(':id')
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.eliminar(id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post(':id/foto')
  @SubirImagen()
  subirFoto(@Param('id', ParseUUIDPipe) id: string, @UploadedFile() archivo: Express.Multer.File) {
    return this.servicio.actualizarFoto(id, archivo);
  }

  @Get(':id/historial')
  historial(@Param('id', ParseUUIDPipe) id: string, @Query() filtro: PaginacionDto) {
    return this.servicio.historial(id, filtro);
  }

  @Get(':id/puntos')
  puntos(@Param('id', ParseUUIDPipe) id: string) {
    return this.fidelidad.estadoCuenta(id);
  }

  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO)
  @Post(':id/puntos/canje')
  async canjear(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CanjearPuntosDto) {
    const valor = await this.fuenteDatos.transaction((gestor) =>
      this.fidelidad.canjear(gestor, id, dto.puntos, dto.descripcion),
    );
    return { puntosCanjeados: dto.puntos, valorBolivianos: valor, ...(await this.fidelidad.estadoCuenta(id)) };
  }
}
