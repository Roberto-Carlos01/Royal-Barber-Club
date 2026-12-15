import { Link } from 'react-router-dom';
import { Scissors } from 'lucide-react';
import { cn } from '@/lib/utilidades';

export function Logo({ className, destino = '/' }: { className?: string; destino?: string }) {
  return (
    <Link to={destino} aria-label="Royal Barber Club, inicio" className={cn('group flex items-center gap-3', className)}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-current/45 transition duration-300 group-hover:rotate-45">
        <Scissors className="size-[1.125rem] -rotate-45" strokeWidth={1.5} />
      </span>
      <span className="font-display text-[1.3rem] leading-none whitespace-nowrap">Royal Barber Club</span>
    </Link>
  );
}
