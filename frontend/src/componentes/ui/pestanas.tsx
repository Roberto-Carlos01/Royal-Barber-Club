import * as PrimitivaPestanas from '@radix-ui/react-tabs';
import { cn } from '@/lib/utilidades';

export const Pestanas = PrimitivaPestanas.Root;

export function ListaPestanas({ className, ...props }: PrimitivaPestanas.TabsListProps) {
  return (
    <PrimitivaPestanas.List
      className={cn('inline-flex flex-wrap gap-5 border-b border-borde', className)}
      {...props}
    />
  );
}

export function Pestana({ className, ...props }: PrimitivaPestanas.TabsTriggerProps) {
  return (
    <PrimitivaPestanas.Trigger
      className={cn(
        '-mb-px border-b-2 border-transparent px-0.5 pb-2.5 pt-1 text-sm font-medium text-texto-suave transition hover:text-texto data-[state=active]:border-realce data-[state=active]:text-texto',
        className,
      )}
      {...props}
    />
  );
}

export function ContenidoPestana({ className, ...props }: PrimitivaPestanas.TabsContentProps) {
  return <PrimitivaPestanas.Content className={cn('mt-4 focus:outline-none', className)} {...props} />;
}
