import { cn, iniciales, urlArchivo } from '@/lib/utilidades';

export function Avatar({ nombre, foto, className }: { nombre: string; foto?: string | null; className?: string }) {
  return foto ? (
    <img src={urlArchivo(foto)} alt={nombre} className={cn('size-9 rounded-full object-cover ring-1 ring-borde foto-editorial', className)} />
  ) : (
    <div
      className={cn(
        'flex size-9 items-center justify-center rounded-full bg-bloque text-xs font-medium text-bloque-texto',
        className,
      )}
      aria-hidden
    >
      {iniciales(nombre)}
    </div>
  );
}
