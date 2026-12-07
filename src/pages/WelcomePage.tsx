import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogoMark } from '../components/ui/LogoMark';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { useAuth } from '../hooks/useAuth';

export function WelcomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true });
      return;
    }
    if (searchParams.get('autostart') === '1') {
      navigate('/login', { replace: true });
    }
  }, [user, navigate, searchParams]);

  return (
    <div className="min-h-screen w-full bg-primary text-on-primary relative overflow-hidden flex flex-col justify-between p-gutter-lg md:p-gutter-xl">
      <div className="noor-star-lattice opacity-[0.06] pointer-events-none absolute inset-0" aria-hidden="true" />

      <header className="relative z-10 pt-gutter-md text-center">
        <p dir="rtl" lang="ar" className="font-display text-display-md md:text-display-lg text-accent-container">
          بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ
        </p>
      </header>

      <main className="relative z-10 max-w-xl mx-auto w-full flex flex-col items-center text-center gap-gutter-lg my-auto py-gutter-xl">
        <div className="w-32 h-32 md:w-36 md:h-36 rounded-xl overflow-hidden border-2 border-accent/60 bg-primary-dark shadow-lg flex items-center justify-center">
          <LogoMark variant="emerald" sizeClass="w-full h-full border-0 rounded-none" alt="Markazi Eidgah Sharif Logo" />
        </div>

        <div className="flex flex-col items-center gap-gutter-xs">
          <h1 dir="rtl" lang="ur" className="font-urdu text-urdu-lg text-on-primary">
            نور مدرسہ منیجر
          </h1>
          <p className="font-headline text-headline-md text-accent-container tracking-wide">
            Noor Madrasa Manager
          </p>
        </div>

        <p className="font-body text-body-lg text-on-primary/90 max-w-md">
          Talba, Hazri, Sabaq aur Fees ek jagah
        </p>

        <div className="flex flex-col items-center gap-gutter-sm">
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-sm rounded-md bg-accent text-on-accent hover:opacity-95 transition-opacity duration-150 font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>Login karein</span>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
          <Link to="/setup" className="text-accent-container hover:underline font-label text-label-sm">Pehla Admin Account Banayein</Link>
          <PWAInstallButton variant="welcome" />
        </div>
      </main>

      <footer className="relative z-10 pb-gutter-sm text-center">
        <p className="font-label text-label-sm text-on-primary/80 tabular-nums">Version 1.0</p>
      </footer>
    </div>
  );
}
