import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { construirOpcionesBaseDatos } from './configuracion/opciones-base-datos';
import { validarEntorno } from './configuracion/validacion-entorno';
import { JwtGuardia } from './comun/guardias/jwt.guardia';
import { RolesGuardia } from './comun/guardias/roles.guardia';
import { ConfiguracionNegocioModule } from './modulos/configuracion-negocio/configuracion-negocio.module';
import { AuditoriaModule } from './modulos/auditoria/auditoria.module';
import { NotificacionesModule } from './modulos/notificaciones/notificaciones.module';
import { ArchivosModule } from './modulos/archivos/archivos.module';
import { UsuariosModule } from './modulos/usuarios/usuarios.module';
import { AutenticacionModule } from './modulos/autenticacion/autenticacion.module';
import { SucursalesModule } from './modulos/sucursales/sucursales.module';
import { EmpleadosModule } from './modulos/empleados/empleados.module';
import { CatalogoModule } from './modulos/catalogo/catalogo.module';
import { ClientesModule } from './modulos/clientes/clientes.module';
import { AgendaModule } from './modulos/agenda/agenda.module';
import { CapacitacionesModule } from './modulos/capacitaciones/capacitaciones.module';
import { CajasModule } from './modulos/cajas/cajas.module';
import { PagosModule } from './modulos/pagos/pagos.module';
import { CitasModule } from './modulos/citas/citas.module';
import { ComisionesModule } from './modulos/comisiones/comisiones.module';
import { InventarioModule } from './modulos/inventario/inventario.module';
import { VentasModule } from './modulos/ventas/ventas.module';
import { AtencionesModule } from './modulos/atenciones/atenciones.module';
import { ReportesModule } from './modulos/reportes/reportes.module';
import { SincronizacionModule } from './modulos/sincronizacion/sincronizacion.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validarEntorno }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: () => construirOpcionesBaseDatos(process.env),
    }),
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot(),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), process.env.DIRECTORIO_ARCHIVOS ?? 'uploads'),
      serveRoot: '/archivos',
      serveStaticOptions: { index: false },
    }),
    ConfiguracionNegocioModule,
    AuditoriaModule,
    NotificacionesModule,
    ArchivosModule,
    UsuariosModule,
    AutenticacionModule,
    SucursalesModule,
    EmpleadosModule,
    CatalogoModule,
    ClientesModule,
    AgendaModule,
    CapacitacionesModule,
    CajasModule,
    PagosModule,
    CitasModule,
    ComisionesModule,
    InventarioModule,
    VentasModule,
    AtencionesModule,
    ReportesModule,
    SincronizacionModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtGuardia },
    { provide: APP_GUARD, useClass: RolesGuardia },
  ],
})
export class AppModule {}
