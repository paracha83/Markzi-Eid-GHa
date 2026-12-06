export type ChipTone = 'success' | 'error' | 'warning' | 'primary' | 'accent' | 'neutral';

interface StatusChipProps {
  label: string;
  tone?: ChipTone;
  icon?: string;
}

export function StatusChip({ label, tone = 'neutral', icon }: StatusChipProps) {
  const classes =
    tone === 'success'
      ? 'bg-success-container text-on-success-container border-success/20'
      : tone === 'error'
        ? 'bg-error-container text-on-error-container border-error/20'
        : tone === 'warning'
          ? 'bg-warning-container text-on-warning-container border-warning/20'
          : tone === 'accent'
            ? 'bg-accent-container text-on-accent-container border-accent/30'
            : tone === 'primary'
              ? 'bg-primary-container text-on-primary-container border-primary/20'
              : 'bg-surface-variant text-on-surface-variant border-outline';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-label text-label-sm whitespace-nowrap shrink-0 ${classes}`}
    >
      {icon && (
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{label}</span>
    </span>
  );
}
