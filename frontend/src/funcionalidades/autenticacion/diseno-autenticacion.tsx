import type { ReactNode } from 'react';
import { Logo } from '@/componentes/comunes/logo';
import { Destello } from '@/componentes/comunes/ornamentos';
import { IMAGENES } from '@/funcionalidades/portal/imagenes';

export function DisenoAutenticacion({ titulo, descripcion, children }: { titulo: string; descripcion: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <div className="absolute inset-y-0 left-0 w-[62%] bg-bloque" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo className="text-bloque-texto" />
          <div className="relative ml-[16%] mr-12">
            <img
              src={IMAGENES.cliente}
              alt="Cliente sonriendo durante su corte"
              className="foto-editorial aspect-[4/5] w-full max-w-md rounded-3xl object-cover shadow-2xl ring-1 ring-white/10"
            />
          </div>
          <div className="max-w-[55%] text-bloque-texto">
            <p className="font-display text-3xl xl:text-4xl">El arte del buen corte</p>
            <p className="font-guion text-4xl text-realce">a tu ritmo</p>
          </div>
        </div>
      </div>
      <div className="relative flex items-center justify-center px-4 py-12">
        <Destello className="absolute right-10 top-10 size-10" titilar />
        <Destello className="absolute bottom-16 left-10 size-6 max-lg:hidden" />
        <div className="animar-aparicion w-full max-w-md">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          <h1 className="font-display text-4xl">{titulo}</h1>
          <p className="mt-3 text-base text-texto-suave">{descripcion}</p>
          <div className="mt-9">{children}</div>
        </div>
      </div>
    </div>
  );
}
