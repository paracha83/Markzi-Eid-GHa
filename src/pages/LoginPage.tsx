import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogoMark } from '../components/ui/LogoMark';
import { OfflineIndicator } from '../components/ui/OfflineIndicator';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { DatabaseUnavailable } from '../components/ui/DatabaseUnavailable';
import { useAuth } from '../hooks/useAuth';
import { madrasaApi } from '../services/api';
import { Modal } from '../components/ui/Modal';

export function LoginPage() {
  const { user, login, loading, configured, inactiveMessage } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  useEffect(() => {
    if (user && user.is_active) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError('Email ya password durust nahi');
      return;
    }
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Email ya password durust nahi');
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetStatus(null);
    try {
      const res = await madrasaApi.resetPassword(resetEmail.trim());
      setResetStatus(res.message);
    } catch (err: unknown) {
      setResetError(err instanceof Error ? err.message : 'Durust email darj karein');
    }
  };

  const displayError = error || inactiveMessage;

  return (
    <div className="min-h-screen w-full bg-background flex flex-col">
      <OfflineIndicator />
      <div className="flex-1 flex items-center justify-center p-gutter-md md:p-gutter-xl">
        <div className="w-full max-w-4xl bg-surface rounded-xl border border-outline noor-shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-2">
          {/* Left Emerald Brand Panel */}
          <aside className="relative bg-primary text-on-primary p-gutter-lg md:p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md overflow-hidden">
            <div className="noor-star-lattice opacity-[0.06] pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="relative z-10 w-20 h-20 md:w-24 md:h-24 rounded-lg overflow-hidden border border-accent/50 bg-primary-dark">
              <LogoMark variant="emerald" sizeClass="w-full h-full border-0 rounded-none" alt="Markazi Eidgah Sharif Logo" />
            </div>
            <div className="relative z-10 flex flex-col items-center gap-1">
              <h1 dir="rtl" lang="ur" className="font-urdu text-urdu-md md:text-urdu-lg text-on-primary">
                نور مدرسہ منیجر
              </h1>
              <p className="font-body text-body-md text-accent-container">Noor Madrasa Manager</p>
            </div>
            <p className="relative z-10 font-body text-body-sm text-on-primary/85 max-w-xs">
              Talba, Hazri, Sabaq aur Fees ka mukammal nizam
            </p>
            <div className="relative z-10 pt-gutter-xs">
              <PWAInstallButton variant="welcome" />
            </div>
          </aside>

          {/* Right Login Form or Database Configuration Error */}
          <main className="p-gutter-lg md:p-gutter-xl flex flex-col justify-center gap-gutter-md">
            {!configured ? (
              <DatabaseUnavailable compact showBackToWelcome />
            ) : (
              <>
                <div>
                  <h2 dir="rtl" lang="ur" className="font-urdu text-urdu-md text-primary-ink text-left">
                    لاگ ان کریں
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Sign in to your madrasa account
                  </p>
                </div>

                {displayError && (
                  <div
                    role="alert"
                    className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-error-container text-on-error-container border border-error/20"
                  >
                    <span className="material-symbols-outlined text-[18px] text-error shrink-0" aria-hidden="true">
                      error
                    </span>
                    <span className="font-body text-body-sm">{displayError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">Email</span>
                    <div className="relative flex items-center">
                      <span
                        className="material-symbols-outlined text-on-surface-variant text-[20px] absolute left-3 pointer-events-none"
                        aria-hidden="true"
                      >
                        mail
                      </span>
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="staff@madrasa.pk"
                        className="w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:ring-2 focus:ring-primary-ink/20 focus:outline-none font-body text-body-md"
                      />
                    </div>
                  </label>

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="login-password" className="font-label text-label-md text-on-surface">
                      Password
                    </label>
                    <div className="relative flex items-center">
                      <span
                        className="material-symbols-outlined text-on-surface-variant text-[20px] absolute left-3 pointer-events-none"
                        aria-hidden="true"
                      >
                        lock
                      </span>
                      <input
                        id="login-password"
                        type={showPwd ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full min-h-[44px] pl-10 pr-11 py-gutter-sm rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:ring-2 focus:ring-primary-ink/20 focus:outline-none font-body text-body-md"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        aria-label="Show or hide password"
                        className="absolute right-1 inline-flex items-center justify-center w-10 h-10 rounded text-on-surface-variant hover:text-primary-ink"
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          {showPwd ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(email);
                        setResetStatus(null);
                        setResetError(null);
                        setForgotOpen(true);
                      }}
                      className="font-label text-label-md text-primary-ink hover:underline min-h-[44px]"
                    >
                      Password bhool gaye?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-gutter-lg rounded-md bg-primary text-on-primary hover:bg-primary-dark disabled:opacity-60 transition-colors font-label text-label-lg"
                  >
                    {loading && (
                      <span className="w-4 h-4 rounded-full border-2 border-on-primary border-t-transparent animate-spin" />
                    )}
                    <span>{loading ? 'Dakhila ho raha hai...' : 'Login'}</span>
                  </button>
                </form>
              </>
            )}
          </main>
        </div>
      </div>

      <Modal
        open={forgotOpen}
        title="Password Reset"
        subtitle="Apna registered email darj karein"
        onClose={() => setForgotOpen(false)}
      >
        <form onSubmit={handleResetSubmit} className="flex flex-col gap-gutter-md">
          {resetError && (
            <div role="alert" className="px-gutter-md py-gutter-sm rounded bg-error-container text-on-error-container text-body-sm">
              {resetError}
            </div>
          )}
          {resetStatus && (
            <div role="status" className="px-gutter-md py-gutter-sm rounded bg-success-container text-on-success-container text-body-sm">
              {resetStatus}
            </div>
          )}
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Email</span>
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Band karein
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              Reset link bhejein
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
