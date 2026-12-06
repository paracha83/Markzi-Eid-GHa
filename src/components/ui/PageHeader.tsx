import React from 'react';
import { Link } from 'react-router-dom';

interface PageHeaderProps {
  urduTitle: string;
  subtitle: string;
  backTo?: string;
  backLabel?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ urduTitle, subtitle, backTo, backLabel, actions }: PageHeaderProps) {
  return (
    <header className="relative overflow-hidden rounded-lg bg-surface border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card">
      <div className="noor-star-lattice opacity-[0.06] pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex items-start gap-gutter-sm">
          {backTo && (
            <Link
              to={backTo}
              aria-label={backLabel || 'Wapas jayein'}
              className="mt-1 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-md bg-surface-variant text-on-surface border border-outline hover:bg-primary-container hover:text-primary-ink transition-colors duration-150 shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </Link>
          )}
          <div>
            <h1
              dir="rtl"
              lang="ur"
              className="font-urdu text-urdu-md md:text-urdu-lg text-primary-ink text-left"
            >
              {urduTitle}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-0.5">{subtitle}</p>
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">{actions}</div>}
      </div>
    </header>
  );
}
