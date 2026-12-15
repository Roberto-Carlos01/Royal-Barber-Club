import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module';
import { ExcepcionesHttpFiltro } from '../src/comun/filtros/excepciones-http.filtro';
import { CaptchaServicio } from '../src/modulos/autenticacion/captcha.servicio';

describe('Flujo completo de reserva, atención y cobro', () => {
  let aplicacion: INestApplication;
  let servidor: ReturnType<INestApplication['getHttpServer']>;
  const tokens: Record<string, string> = {};

  const iniciarSesion = async (identificador: string, contrasena: string) => {
    const respuesta = await request(servidor)
      .post('/api/v1/autenticacion/iniciar-sesion')
      .send({ identificador, contrasena, captchaId: 'e2e-captcha', captchaRespuesta: 'VALID' })
      .expect(200);
    return respuesta.body.tokenAcceso as string;
  };

  const manana = () => new Date(Date.now() + 86400000).toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    jest.spyOn(modulo.get(CaptchaServicio), 'validar').mockImplementation(() => undefined);
    aplicacion = modulo.createNestApplication();
    aplicacion.setGlobalPrefix('api/v1');
    aplicacion.use(cookieParser());
    aplicacion.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    aplicacion.useGlobalFilters(new ExcepcionesHttpFiltro());
    await aplicacion.init();
    servidor = aplicacion.getHttpServer();
    tokens.cliente = await iniciarSesion('cliente.demo', 'Barberia2026');
    tokens.encargado = await iniciarSesion('encargado.villaadela', 'Barberia2026');
    tokens.barbero = await iniciarSesion('kevin.choque', 'Barberia2026');
  }, 30000);

  afterAll(async () => {
    await aplicacion.close();
  });

  it('rechaza credenciales incorrectas', async () => {
    await request(servidor)
      .post('/api/v1/autenticacion/iniciar-sesion')
      .send({ identificador: 'usuario.inexistente', contrasena: 'incorrecta1', captchaId: 'e2e-captcha', captchaRespuesta: 'VALID' })
      .expect(401);
  });

  it('genera desafío CAPTCHA en SVG', async () => {
    const respuesta = await request(servidor).get('/api/v1/autenticacion/captcha').expect(200);
    expect(respuesta.body.captchaId).toBeTruthy();
    expect(respuesta.body.imagenSvg).toContain('<svg');
  });

  it('exporta el reporte ejecutivo en formato PDF', async () => {
    const respuesta = await request(servidor)
      .get('/api/v1/reportes/ejecutivo?desde=2026-01-01&hasta=2026-12-31')
      .set('Authorization', `Bearer ${tokens.encargado}`)
      .expect(200);
    expect(respuesta.headers['content-type']).toContain('application/pdf');
    expect(Buffer.from(respuesta.body).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('impide que un barbero gestione empleados', async () => {
    await request(servidor).get('/api/v1/empleados').set('Authorization', `Bearer ${tokens.barbero}`).expect(403);
  });

  it('valida los datos de entrada del registro', async () => {
    const respuesta = await request(servidor).post('/api/v1/autenticacion/registro').send({ correo: 'no-es-correo', aceptaTerminos: false }).expect(400);
    expect(respuesta.body.errores.length).toBeGreaterThan(0);
  });

  it('reserva, confirma el adelanto, atiende y cobra', async () => {
    const sucursales = (await request(servidor).get('/api/v1/sucursales').expect(200)).body;
    const villaAdela = sucursales.find((sucursal: { nombre: string }) => sucursal.nombre === 'Villa Adela');
    const servicios = (await request(servidor).get('/api/v1/servicios?soloActivos=true').expect(200)).body.datos;
    const corte = servicios.find((servicio: { nombre: string }) => servicio.nombre === 'Corte clásico');

    const disponibilidad = (
      await request(servidor)
        .get(`/api/v1/agenda/disponibilidad?sucursalId=${villaAdela.id}&fecha=${manana()}&serviciosIds=${corte.id}`)
        .expect(200)
    ).body;
    const barbero = disponibilidad.barberos.find((registro: { horarios: string[] }) => registro.horarios.length > 3);
    expect(barbero).toBeDefined();
    const horario = barbero.horarios[barbero.horarios.length - 2];

    const cita = (
      await request(servidor)
        .post('/api/v1/citas')
        .set('Authorization', `Bearer ${tokens.cliente}`)
        .send({ sucursalId: villaAdela.id, barberoId: barbero.barberoId, inicio: `${manana()}T${horario}:00-04:00`, serviciosIds: [corte.id] })
        .expect(201)
    ).body;
    expect(cita.estado).toBe('PENDIENTE');
    expect(cita.montoAdelanto).toBeCloseTo(corte.precio * 0.3, 2);
    expect(cita.pago.qrImagenBase64).toMatch(/^data:image\/png;base64,/);

    await request(servidor)
      .post('/api/v1/citas')
      .set('Authorization', `Bearer ${tokens.cliente}`)
      .send({ sucursalId: villaAdela.id, barberoId: barbero.barberoId, inicio: `${manana()}T${horario}:00-04:00`, serviciosIds: [corte.id] })
      .expect(400);

    await request(servidor)
      .post('/api/v1/cajas/abrir')
      .set('Authorization', `Bearer ${tokens.encargado}`)
      .send({ sucursalId: villaAdela.id, montoInicial: 50 });

    const pago = (
      await request(servidor).patch(`/api/v1/pagos/${cita.pago.id}/confirmar`).set('Authorization', `Bearer ${tokens.encargado}`).send({}).expect(200)
    ).body;
    expect(pago.estado).toBe('CONFIRMADO');

    const citaConfirmada = (await request(servidor).get(`/api/v1/citas/${cita.id}`).set('Authorization', `Bearer ${tokens.cliente}`).expect(200)).body;
    expect(citaConfirmada.estado).toBe('CONFIRMADA');

    const atencion = (
      await request(servidor)
        .post('/api/v1/atenciones')
        .set('Authorization', `Bearer ${tokens.encargado}`)
        .send({ citaId: cita.id, barberoId: barbero.barberoId })
        .expect(201)
    ).body;
    expect(atencion.saldoPendiente).toBeCloseTo(corte.precio - cita.montoAdelanto, 2);

    const cobro = (
      await request(servidor).post(`/api/v1/atenciones/${atencion.id}/cobrar`).set('Authorization', `Bearer ${tokens.encargado}`).send({ metodo: 'EFECTIVO' }).expect(201)
    ).body;
    expect(cobro.montoCobrado).toBeCloseTo(corte.precio - cita.montoAdelanto, 2);
    expect(cobro.comisionBarbero).toBeCloseTo(corte.precio * 0.5, 2);
    expect(cobro.puntosGanados).toBe(Math.floor(corte.precio / 10));

    await request(servidor).post(`/api/v1/atenciones/${atencion.id}/cobrar`).set('Authorization', `Bearer ${tokens.encargado}`).send({ metodo: 'EFECTIVO' }).expect(400);

    const valoracion = (
      await request(servidor)
        .post(`/api/v1/atenciones/${atencion.id}/valoracion`)
        .set('Authorization', `Bearer ${tokens.cliente}`)
        .send({ puntuacion: 5, comentario: 'Excelente atención' })
        .expect(201)
    ).body;
    expect(valoracion.puntuacion).toBe(5);
  });

  it('sincroniza atenciones registradas sin conexión de forma idempotente', async () => {
    const servicios = (await request(servidor).get('/api/v1/servicios?soloActivos=true').expect(200)).body.datos;
    const idLocal = crypto.randomUUID();
    const operacion = { idLocal, tipo: 'ATENCION', datos: { nombreClienteLibre: 'Cliente offline', serviciosIds: [servicios[0].id], cobro: { metodo: 'EFECTIVO' } } };
    const primera = (
      await request(servidor).post('/api/v1/sincronizacion/lote').set('Authorization', `Bearer ${tokens.barbero}`).send({ operaciones: [operacion] }).expect(200)
    ).body;
    expect(primera.resultados[0].estado).toBe('OK');
    const segunda = (
      await request(servidor).post('/api/v1/sincronizacion/lote').set('Authorization', `Bearer ${tokens.barbero}`).send({ operaciones: [operacion] }).expect(200)
    ).body;
    expect(segunda.resultados[0].estado).toBe('DUPLICADO');
    expect(segunda.resultados[0].idServidor).toBe(primera.resultados[0].idServidor);
  });
});
