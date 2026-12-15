import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { http } from '@/api/cliente-http';
import { Campo } from '@/componentes/comunes/campo';
import { Boton } from '@/componentes/ui/boton';
import { Entrada } from '@/componentes/ui/entrada';

interface RespuestaCaptcha {
  captchaId: string;
  imagenSvg: string;
}

interface PropiedadesCampoCaptcha {
  valor: string;
  error?: string;
  refresco: number;
  alCambiarId: (id: string) => void;
  alCambiarValor: (valor: string) => void;
}

export function CampoCaptcha({ valor, error, refresco, alCambiarId, alCambiarValor }: PropiedadesCampoCaptcha) {
  const [svg, setSvg] = useState<string>('');
  const [cargando, setCargando] = useState(false);
  const alCambiarIdRef = useRef(alCambiarId);
  const alCambiarValorRef = useRef(alCambiarValor);
  alCambiarIdRef.current = alCambiarId;
  alCambiarValorRef.current = alCambiarValor;

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const { data } = await http.get<RespuestaCaptcha>('/autenticacion/captcha');
      alCambiarIdRef.current(data.captchaId);
      alCambiarValorRef.current('');
      setSvg(data.imagenSvg);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar, refresco]);

  return (
    <Campo etiqueta="Verificación de seguridad (CAPTCHA)" error={error}>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 rounded-xl border border-borde bg-superficie-2/60 p-1.5">
          {svg ? (
            <img
              src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`}
              alt="Código CAPTCHA de verificación"
              className="h-[46px] w-[156px] rounded-lg object-contain select-none"
            />
          ) : (
            <div className="flex h-[46px] w-[156px] items-center justify-center rounded-lg bg-superficie-2 text-xs text-texto-suave">
              Cargando…
            </div>
          )}
          <Boton
            type="button"
            variante="fantasma"
            tamano="icono"
            disabled={cargando}
            onClick={() => void cargar()}
            aria-label="Generar nuevo CAPTCHA"
            title="Generar otro código"
          >
            <RefreshCw className={cargando ? 'animate-spin' : undefined} />
          </Boton>
        </div>
        <div className="relative flex-1">
          <ShieldCheck className="pointer-events-none absolute left-3 top-3 size-4 text-texto-suave" />
          <Entrada
            value={valor}
            onChange={(evento) => alCambiarValor(evento.target.value.toUpperCase())}
            placeholder="Código de la imagen"
            maxLength={8}
            autoComplete="off"
            spellCheck={false}
            className="pl-9 font-mono uppercase tracking-widest"
          />
        </div>
      </div>
    </Campo>
  );
}
