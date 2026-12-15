import { http } from '@/api/cliente-http';
import { baseLocal, type OperacionPendiente, type TipoOperacionLocal } from './base-local';

interface ResultadoSincronizacion {
  procesadas: number;
  exitosas: number;
  resultados: { idLocal: string; estado: 'OK' | 'DUPLICADO' | 'ERROR'; idServidor?: string; error?: string }[];
}

type Suscriptor = (pendientes: number) => void;
const suscriptores = new Set<Suscriptor>();

async function notificar() {
  const pendientes = await baseLocal.operaciones.count();
  suscriptores.forEach((suscriptor) => suscriptor(pendientes));
}

export function suscribirPendientes(suscriptor: Suscriptor) {
  suscriptores.add(suscriptor);
  void notificar();
  return () => {
    suscriptores.delete(suscriptor);
  };
}

export async function encolar(tipo: TipoOperacionLocal, datos: Record<string, unknown>, descripcion: string) {
  const operacion: OperacionPendiente = {
    idLocal: crypto.randomUUID(),
    tipo,
    datos,
    descripcion,
    creadoEn: new Date().toISOString(),
    intentos: 0,
  };
  await baseLocal.operaciones.add(operacion);
  await notificar();
  return operacion;
}

export function listarPendientes() {
  return baseLocal.operaciones.orderBy('creadoEn').toArray();
}

export async function descartar(idLocal: string) {
  await baseLocal.operaciones.delete(idLocal);
  await notificar();
}

let sincronizando = false;

export async function sincronizar(): Promise<ResultadoSincronizacion | null> {
  if (sincronizando || !navigator.onLine) {
    return null;
  }
  const pendientes = await listarPendientes();
  if (pendientes.length === 0) {
    return null;
  }
  sincronizando = true;
  try {
    const { data } = await http.post<ResultadoSincronizacion>('/sincronizacion/lote', {
      operaciones: pendientes.map(({ idLocal, tipo, datos, creadoEn }) => ({ idLocal, tipo, datos, creadoEn })),
    });
    for (const resultado of data.resultados) {
      if (resultado.estado === 'ERROR') {
        await baseLocal.operaciones.update(resultado.idLocal, {
          ultimoError: resultado.error,
          intentos: (pendientes.find((operacion) => operacion.idLocal === resultado.idLocal)?.intentos ?? 0) + 1,
        });
      } else {
        await baseLocal.operaciones.delete(resultado.idLocal);
      }
    }
    return data;
  } finally {
    sincronizando = false;
    await notificar();
  }
}

export async function guardarCatalogo(clave: string, datos: unknown) {
  await baseLocal.catalogo.put({ clave, datos, actualizadoEn: new Date().toISOString() });
}

export async function leerCatalogo<T>(clave: string): Promise<T | null> {
  return ((await baseLocal.catalogo.get(clave))?.datos as T) ?? null;
}
