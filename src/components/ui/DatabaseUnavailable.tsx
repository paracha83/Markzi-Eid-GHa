import { Link } from 'react-router-dom';
import { LogoMark } from './LogoMark';

interface DatabaseUnavailableProps {
  compact?: boolean;
  showBackToWelcome?: boolean;
}

export function DatabaseUnavailable({
  compact = false,
  showBackToWelcome = true,
}: DatabaseUnavailableProps) {
  const card = (
    <div
      role="alert"
      className="w-full max-w-md bg-surface rounded-xl border border-outline p-gutter-lg md:p-gutter-xl noor-shadow-card text-center flex flex-col items-center gap-gutter-md"
    >
      <LogoMark variant="full" sizeClass="w-16 h-16" alt="Markazi Eidgah Sharif Logo" />
      <div className="w-12 h-12 rounded-full bg-error-container text-error flex items-center justify-center">
        <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
          cloud_off
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <h1 dir="rtl" lang="ur" className="font-urdu text-urdu-md text-primary-ink">
          ڈیٹا بیس منسلک نہیں ہے
        </h1>
        <h2 className="font-headline text-headline-sm text-on-surface">Database Connect Nahi Hai</h2>
      </div>
      <p className="font-body text-body-md text-on-surface-variant">
        Supabase database configuration maujood nahi hai. App chalane ke liye environment variables mein{' '}
        <code className="font-mono text-body-sm bg-surface-variant px-1.5 py-0.5 rounded">
          VITE_SUPABASE_URL
        </code>{' '}
        aur{' '}
        <code className="font-mono text-body-sm bg-surface-variant px-1.5 py-0.5 rounded">
          VITE_SUPABASE_ANON_KEY
        </code>{' '}
        shamil karein.
      </p>
      {showBackToWelcome && (
        <Link
          to="/welcome"
          className="inline-flex items-center justify-center min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md"
        >
          Welcome par wapas jayein
        </Link>
      )}
    </div>
  );

  if (compact) return card;

  return (
    <div className="min-h-screen w-full bg-background flex items-center justify-center p-gutter-md">
      {card}
    </div>
  );
}
