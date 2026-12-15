import type { ReactNode } from 'react';
import * as PrimitivaMenu from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/utilidades';

export function Menu({ disparador, children }: { disparador: ReactNode; children: ReactNode }) {
  return (
    <PrimitivaMenu.Root>
      <PrimitivaMenu.Trigger asChild>{disparador}</PrimitivaMenu.Trigger>
      <PrimitivaMenu.Portal>
        <PrimitivaMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-48 rounded-xl border border-borde bg-superficie p-1.5 shadow-xl animar-aparicion"
        >
          {children}
        </PrimitivaMenu.Content>
      </PrimitivaMenu.Portal>
    </PrimitivaMenu.Root>
  );
}

export function OpcionMenu({ className, ...props }: PrimitivaMenu.DropdownMenuItemProps) {
  return (
    <PrimitivaMenu.Item
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-superficie-2 [&_svg]:size-4',
        className,
      )}
      {...props}
    />
  );
}

export function SeparadorMenu() {
  return <PrimitivaMenu.Separator className="my-1 h-px bg-borde" />;
}
