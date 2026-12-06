interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: 'primary' | 'success' | 'error' | 'warning' | 'accent';
}

export function StatCard({ label, value, sublabel, tone = 'primary' }: StatCardProps) {
  const barColor =
    tone === 'success'
      ? 'bg-success'
      : tone === 'error'
        ? 'bg-error'
        : tone === 'warning'
          ? 'bg-warning'
          : tone === 'accent'
            ? 'bg-accent'
            : 'bg-primary';

  const valueColor =
    tone === 'success'
      ? 'text-on-success-container'
      : tone === 'error'
        ? 'text-error'
        : tone === 'warning'
          ? 'text-on-warning-container'
          : tone === 'accent'
            ? 'text-on-accent-container'
            : 'text-primary-ink';

  return (
    <article className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card overflow-hidden flex flex-col justify-between">
      <div className={`h-1.5 w-20 mx-auto -mt-4 mb-gutter-sm rounded-b-full ${barColor}`} aria-hidden="true" />
      <span className="font-label text-label-md text-on-surface-variant">{label}</span>
      <p className={`font-headline text-headline-md md:text-headline-lg ${valueColor} tabular-nums mt-1`}>
        {value}
      </p>
      {sublabel && (
        <span className="font-body text-body-sm text-on-surface-variant mt-1 tabular-nums">{sublabel}</span>
      )}
    </article>
  );
}
