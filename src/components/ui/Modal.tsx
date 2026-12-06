import React, { useEffect } from 'react';

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-primary-dark/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-surface text-on-surface rounded-lg border border-outline shadow-lg overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-gutter-sm p-gutter-md border-b border-outline bg-surface-variant/50">
          <div>
            <h2 id="modal-heading" className="font-headline text-headline-sm text-primary-ink">
              {title}
            </h2>
            {subtitle && <p className="font-body text-body-sm text-on-surface-variant">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Band karein"
            className="inline-flex items-center justify-center w-11 h-11 rounded-md text-on-surface-variant hover:bg-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
        <div className="p-gutter-md md:p-gutter-lg max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
