import { useState } from 'react';

interface LogoMarkProps {
  variant?: 'emerald' | 'full';
  customSrc?: string | null;
  sizeClass?: string;
  alt?: string;
}

export function LogoMark({
  variant = 'full',
  customSrc,
  sizeClass = 'w-12 h-12',
  alt = 'Markazi Eidgah Sharif Logo',
}: LogoMarkProps) {
  const [errored, setErrored] = useState(false);
  const src =
    customSrc && customSrc.trim() && !errored
      ? customSrc
      : variant === 'emerald'
        ? '/logo/logo-on-emerald.png'
        : '/logo/logo-full-color.png';

  return (
    <div
      className={`${sizeClass} rounded-md overflow-hidden border border-accent/40 shrink-0 flex items-center justify-center ${
        variant === 'emerald' ? 'bg-primary' : 'bg-surface'
      }`}
    >
      {!errored ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setErrored(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <svg viewBox="0 0 64 64" className="w-3/4 h-3/4 text-accent" aria-hidden="true">
          <rect x="14" y="14" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <rect
            x="14"
            y="14"
            width="36"
            height="36"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            transform="rotate(45 32 32)"
          />
          <circle cx="32" cy="32" r="8" fill="currentColor" opacity="0.25" />
        </svg>
      )}
    </div>
  );
}
