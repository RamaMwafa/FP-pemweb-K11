import type { ReactNode } from 'react';

type BadgeVariant = 'blue' | 'yellow' | 'green' | 'gray' | 'red';

interface BadgeProps {
    children: ReactNode;
    variant?: BadgeVariant;
    className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  blue: 'bg-sky-100 text-kanpus-blue',
  yellow: 'bg-kanpus-yellow text-foreground',
  green: 'bg-emerald-100 text-emerald-700',
  gray: 'bg-slate-200 text-slate-600',
  red: 'bg-rose-100 text-rose-700',   
};

export function Badge({ children, variant = 'blue', className = '' }: BadgeProps) {
    return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
    );
}