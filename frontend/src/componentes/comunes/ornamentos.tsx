import type { ReactNode } from 'react';
import { Scissors } from 'lucide-react';
import { cn } from '@/lib/utilidades';

export function Destello({ className, titilar = false }: { className?: string; titilar?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn('pointer-events-none text-realce', titilar && 'animar-titileo', className)}>
      <path d="M12 0C12.7 7.6 16.4 11.3 24 12C16.4 12.7 12.7 16.4 12 24C11.3 16.4 7.6 12.7 0 12C7.6 11.3 11.3 7.6 12 0Z" fill="currentColor" />
    </svg>
  );
}

export function SelloCircular({ texto, className }: { texto: string; className?: string }) {
  return (
    <div className={cn('relative size-32', className)} aria-hidden>
      <svg viewBox="0 0 120 120" className="animar-giro absolute inset-0 size-full text-texto-suave">
        <defs>
          <path id="circulo-sello" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1 -92 0" />
        </defs>
        <text className="fill-current" style={{ fontFamily: 'var(--font-sans)', fontSize: 8.4, letterSpacing: '0.2em', textTransform: '' }}>
          <textPath href="#circulo-sello" textLength={284} lengthAdjust="spacing">{texto}</textPath>
        </text>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <Scissors className="size-7 -rotate-45 text-texto-suave" strokeWidth={1.25} />
      </div>
    </div>
  );
}

export function OrnamentoTijera({ className }: { className?: string }) {
  return (
    <span className={cn('pointer-events-none flex items-center gap-1 text-realce', className)} aria-hidden>
      <span className="h-px w-5 bg-current" />
      <Scissors className="size-3 -rotate-90" strokeWidth={1.5} />
      <span className="h-px w-5 bg-current" />
    </span>
  );
}

export function FotoEnMarco({
  src,
  alt,
  className,
  claseFoto,
  lado = 'izquierda',
  children,
}: {
  src: string;
  alt: string;
  className?: string;
  claseFoto?: string;
  lado?: 'izquierda' | 'derecha';
  children?: ReactNode;
}) {
  return (
    <div className={cn('relative', className)}>
      <div
        className={cn(
          'absolute -bottom-3 top-[16%] rounded-3xl bg-gradient-to-br from-bloque to-realce/80 opacity-90',
          lado === 'izquierda' ? '-left-4 right-[14%] sm:-left-8' : '-right-4 left-[14%] sm:-right-8',
        )}
      />
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={cn('foto-editorial relative block size-full rounded-3xl object-cover shadow-xl ring-1 ring-black/10', claseFoto)}
      />
      {children}
    </div>
  );
}

export function EncabezadoSeccion({
  titulo,
  guion,
  descripcion,
  className,
  claseGuion,
  alineacion = 'izquierda',
}: {
  titulo: string;
  guion?: string;
  descripcion?: string;
  className?: string;
  claseGuion?: string;
  alineacion?: 'izquierda' | 'centro';
}) {
  return (
    <div className={cn(alineacion === 'centro' && 'text-center', className)}>
      <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.4vw,3.25rem)]">{titulo}</h2>
      {guion && <p className={cn('-mt-1 font-guion text-4xl text-acento sm:text-5xl', claseGuion)}>{guion}</p>}
      {descripcion && <p className={cn('mt-4 max-w-xl text-lg leading-relaxed text-texto-suave', alineacion === 'centro' && 'mx-auto')}>{descripcion}</p>}
    </div>
  );
}
