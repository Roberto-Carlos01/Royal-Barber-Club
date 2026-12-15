import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utilidades';

const baseCampo =
  'w-full rounded-xl border border-borde bg-superficie px-3.5 text-sm text-texto placeholder:text-texto-suave/70 transition duration-150 hover:border-texto/30 focus:outline-none focus:ring-3 focus:ring-realce/25 focus:border-realce disabled:opacity-60';

export const Entrada = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(baseCampo, 'h-10', className)} {...props} />
));
Entrada.displayName = 'Entrada';

export const AreaTexto = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => <textarea ref={ref} className={cn(baseCampo, 'min-h-20 py-2', className)} {...props} />,
);
AreaTexto.displayName = 'AreaTexto';

export const Selector = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select ref={ref} className={cn(baseCampo, 'h-10 pr-8', className)} {...props}>
      {children}
    </select>
  ),
);
Selector.displayName = 'Selector';

export function Etiqueta({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('rotulo text-texto-suave', className)} {...props} />;
}

export function Casilla({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type="checkbox" className={cn('size-4 rounded border-borde accent-[var(--acento)]', className)} {...props} />;
}
