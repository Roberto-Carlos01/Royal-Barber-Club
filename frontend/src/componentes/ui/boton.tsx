import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utilidades';

const variantesBoton = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-150 ease-navaja focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-anillo focus-visible:ring-offset-2 focus-visible:ring-offset-fondo disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variante: {
        primario: 'bg-primario text-primario-texto hover:bg-primario/90',
        realce: 'bg-realce text-realce-texto hover:brightness-95',
        secundario: 'bg-superficie-2 text-texto hover:bg-borde',
        contorno: 'border border-texto/25 bg-transparent hover:border-texto/60 hover:bg-superficie',
        fantasma: 'hover:bg-superficie-2 text-texto',
        peligro: 'bg-peligro text-white hover:brightness-110',
        exito: 'bg-exito text-white hover:brightness-110',
        enlace: 'text-primario underline-offset-4 hover:underline px-0 normal-case tracking-normal text-sm',
      },
      tamano: {
        sm: 'h-9 px-3.5 text-sm',
        md: 'h-10 px-4',
        lg: 'h-13 px-7 text-base',
        icono: 'h-9 w-9',
      },
    },
    defaultVariants: { variante: 'primario', tamano: 'md' },
  },
);

export interface PropiedadesBoton extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof variantesBoton> {
  comoHijo?: boolean;
  cargando?: boolean;
}

export const Boton = forwardRef<HTMLButtonElement, PropiedadesBoton>(
  ({ className, variante, tamano, comoHijo = false, cargando = false, disabled, children, ...props }, ref) => {
    const Componente = comoHijo ? Slot : 'button';
    return (
      <Componente
        ref={ref}
        className={cn(variantesBoton({ variante, tamano }), className)}
        disabled={disabled || cargando}
        {...props}
      >
        {comoHijo ? (
          children
        ) : (
          <>
            {cargando && <Loader2 className="animate-spin" />}
            {children}
          </>
        )}
      </Componente>
    );
  },
);
Boton.displayName = 'Boton';
