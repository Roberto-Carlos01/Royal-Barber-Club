import { Check, Circle } from 'lucide-react';
import { cn } from '@/lib/utilidades';

export type NivelFortaleza = 'vacia' | 'debil' | 'intermedia' | 'fuerte';

export interface EvaluacionContrasena {
  nivel: NivelFortaleza;
  etiqueta: string;
  segmentos: number;
  criterios: {
    longitudMinima: boolean;
    longitudFuerte: boolean;
    tieneMayuscula: boolean;
    tieneMinuscula: boolean;
    tieneNumero: boolean;
    tieneSimbolo: boolean;
  };
}

export function evaluarFortalezaContrasena(contrasena: string): EvaluacionContrasena {
  const tieneMayuscula = /[A-Z]/.test(contrasena);
  const tieneMinuscula = /[a-z]/.test(contrasena);
  const tieneNumero = /[0-9]/.test(contrasena);
  const tieneSimbolo = /[^A-Za-z0-9]/.test(contrasena);
  const longitudMinima = contrasena.length >= 8;
  const longitudFuerte = contrasena.length >= 10;

  if (!contrasena) {
    return {
      nivel: 'vacia',
      etiqueta: '',
      segmentos: 0,
      criterios: { longitudMinima, longitudFuerte, tieneMayuscula, tieneMinuscula, tieneNumero, tieneSimbolo },
    };
  }

  const esSecuenciaSimple = /^([a-zA-Z0-9])\1+$/.test(contrasena) || contrasena.toLowerCase().includes('123456');
  const cumpleMinimo = longitudMinima && (tieneMayuscula || tieneMinuscula) && tieneNumero && !esSecuenciaSimple;
  const puntajeExtra = [longitudFuerte, tieneMayuscula && tieneMinuscula, tieneSimbolo].filter(Boolean).length;

  let nivel: NivelFortaleza = 'debil';
  let etiqueta = 'Débil';
  let segmentos = 1;

  if (cumpleMinimo && puntajeExtra >= 2) {
    nivel = 'fuerte';
    etiqueta = 'Fuerte';
    segmentos = 3;
  } else if (cumpleMinimo) {
    nivel = 'intermedia';
    etiqueta = 'Intermedia';
    segmentos = 2;
  }

  return {
    nivel,
    etiqueta,
    segmentos,
    criterios: { longitudMinima, longitudFuerte, tieneMayuscula, tieneMinuscula, tieneNumero, tieneSimbolo },
  };
}

const COLOR_SEGMENTO: Record<NivelFortaleza, string> = {
  vacia: 'bg-superficie-2',
  debil: 'bg-peligro',
  intermedia: 'bg-aviso',
  fuerte: 'bg-exito',
};

const COLOR_TEXTO: Record<NivelFortaleza, string> = {
  vacia: 'text-texto-suave',
  debil: 'text-peligro',
  intermedia: 'text-aviso',
  fuerte: 'text-exito',
};

export function IndicadorFortaleza({ contrasena }: { contrasena: string }) {
  if (!contrasena) {
    return null;
  }
  const evaluacion = evaluarFortalezaContrasena(contrasena);
  const items = [
    { texto: '8+ caracteres', ok: evaluacion.criterios.longitudMinima },
    { texto: 'Letras y números', ok: (evaluacion.criterios.tieneMayuscula || evaluacion.criterios.tieneMinuscula) && evaluacion.criterios.tieneNumero },
    { texto: 'Mayúscula y minúscula', ok: evaluacion.criterios.tieneMayuscula && evaluacion.criterios.tieneMinuscula },
    { texto: 'Símbolo (!@#…) y 10+ chars', ok: evaluacion.criterios.tieneSimbolo && evaluacion.criterios.longitudFuerte },
  ];

  return (
    <div className="mt-2 rounded-xl border border-borde/80 bg-superficie-2/60 p-3" aria-live="polite">
      <div className="flex items-center justify-between text-xs">
        <span className="text-texto-suave">Seguridad de la contraseña</span>
        <span className={cn('font-semibold', COLOR_TEXTO[evaluacion.nivel])}>{evaluacion.etiqueta}</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {[1, 2, 3].map((indice) => (
          <div
            key={indice}
            className={cn(
              'h-1.5 rounded-full transition-colors duration-200',
              indice <= evaluacion.segmentos ? COLOR_SEGMENTO[evaluacion.nivel] : 'bg-borde',
            )}
          />
        ))}
      </div>
      <ul className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-texto-suave">
        {items.map((item) => (
          <li key={item.texto} className={cn('flex items-center gap-1.5', item.ok && 'text-texto')}>
            {item.ok ? <Check className="size-3 shrink-0 text-exito" /> : <Circle className="size-2.5 shrink-0 opacity-40" />}
            <span>{item.texto}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
