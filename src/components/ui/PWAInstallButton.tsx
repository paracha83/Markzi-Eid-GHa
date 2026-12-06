import React, { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

type PWAInstallVariant = 'sidebar' | 'compact' | 'welcome' | 'settings';

interface PWAInstallButtonProps {
  variant?: PWAInstallVariant;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'sidebar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <span className="inline-flex items-center gap-1.5 font-label text-label-md text-success">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            verified
          </span>
          <span>App Installed Hai (Standalone)</span>
        </span>
      );
    }
    return null;
  }

  const inIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const renderButton = () => {
    const iconName = isIOS ? 'ios_share' : isInstallable ? 'install_mobile' : 'download';

    if (variant === 'compact') {
      return (
        <button
          type="button"
          onClick={handleInstallClick}
          aria-label="Mobile par App Install Karein"
          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-md bg-accent text-on-accent hover:opacity-95 font-label text-label-sm shrink-0 transition-opacity"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {iconName}
          </span>
          <span>Install</span>
        </button>
      );
    }

    if (variant === 'welcome') {
      return (
        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-xs rounded-md border border-accent/70 bg-primary-dark/70 text-accent-container hover:bg-primary-dark transition-colors font-label text-label-md"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {iconName}
          </span>
          <span>Mobile mein App Install Karein (Offline)</span>
        </button>
      );
    }

    if (variant === 'settings') {
      return (
        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-gutter-md rounded-md bg-accent text-on-accent hover:opacity-95 font-label text-label-md"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {iconName}
          </span>
          <span>App Install Karein (Mobile / Desktop)</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={handleInstallClick}
        title="Mobile / Desktop par App Install Karein"
        className="flex items-center justify-center lg:justify-start gap-gutter-sm min-h-[44px] px-2.5 lg:px-gutter-sm rounded-md bg-accent text-on-accent hover:opacity-95 font-label text-label-md transition-opacity shrink-0"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          {iconName}
        </span>
        <span className="hidden lg:inline truncate">App Install Karein</span>
      </button>
    );
  };

  return (
    <>
      {renderButton()}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-surface text-on-surface border border-outline p-gutter-lg shadow-xl flex flex-col gap-gutter-md text-left">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-primary-ink">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  install_mobile
                </span>
                <h3 id="pwa-install-guide-title" className="font-headline text-headline-sm">
                  Mobile / Desktop par App Install Karein
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Band karein"
                className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-outline text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {isIOS ? (
              <ol className="flex flex-col gap-2 font-body text-body-md text-on-surface-variant list-decimal pl-5">
                <li>
                  Safari ke neeche <strong>Share</strong> icon par tap karein.
                </li>
                <li>
                  Scroll karke <strong>Add to Home Screen</strong> chunein aur <strong>Add</strong> dabaein.
                </li>
                <li>
                  Home screen par <strong>Noor Madrasa</strong> icon aa jayega aur offline chalega.
                </li>
              </ol>
            ) : (
              <div className="flex flex-col gap-3 font-body text-body-sm text-on-surface-variant">
                <div className="p-3 rounded-md bg-primary-container/50 border border-primary/20">
                  <p className="font-label text-label-md text-primary-ink mb-1">
                    Android (Chrome / Edge):
                  </p>
                  <ol className="list-decimal pl-5 flex flex-col gap-1">
                    <li>
                      Browser ke upar konay mein <strong>⋮ (Menu)</strong> par tap karein.
                    </li>
                    <li>
                      <strong>Install app</strong> ya <strong>Add to Home screen</strong> chunein.
                    </li>
                  </ol>
                </div>

                <div className="p-3 rounded-md bg-surface-variant/60 border border-outline">
                  <p className="font-label text-label-md text-on-surface mb-1">
                    iPhone / iPad (Safari):
                  </p>
                  <ol className="list-decimal pl-5 flex flex-col gap-1">
                    <li>
                      Neeche <strong>Share</strong> icon par tap karein.
                    </li>
                    <li>
                      <strong>Add to Home Screen</strong> chunein aur <strong>Add</strong> dabaein.
                    </li>
                  </ol>
                </div>

                {inIframe && (
                  <p className="font-label text-label-sm text-warning">
                    Note: Agar aap preview window mein hain to native install ke liye app ko apne mobile browser (Chrome ya Safari) ke seedhe link par kholein.
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md"
            >
              Samajh Aa Gaya
            </button>
          </div>
        </div>
      )}
    </>
  );
};
