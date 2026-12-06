import React from 'react';

interface EmptyStateProps {
  title: string;
  subtitle?: string;
  icon?: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, subtitle, icon = 'auto_awesome', action }: EmptyStateProps) {
  return (
    <div className="relative overflow-hidden rounded-lg bg-surface border border-outline p-gutter-xl text-center flex flex-col items-center justify-center gap-gutter-sm noor-shadow-card">
      <div className="noor-star-lattice opacity-[0.06] pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative z-10 w-16 h-16 rounded-full bg-primary-container border border-accent/40 flex items-center justify-center text-primary-ink">
        <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
          {icon}
        </span>
      </div>
      <h2 className="relative z-10 font-headline text-headline-sm text-on-surface">{title}</h2>
      {subtitle && (
        <p className="relative z-10 font-body text-body-md text-on-surface-variant max-w-md">{subtitle}</p>
      )}
      {action && <div className="relative z-10 mt-gutter-xs">{action}</div>}
    </div>
  );
}
