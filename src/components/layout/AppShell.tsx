import React from 'react';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { useMadrasaData } from '../../hooks/useMadrasaData';
import { useAuth, getRoleUrduLabel } from '../../hooks/useAuth';
import { LogoMark } from '../ui/LogoMark';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { OfflineIndicator } from '../ui/OfflineIndicator';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { data } = useMadrasaData();
  const { user } = useAuth();

  return (
    <div className="min-h-screen w-full bg-background text-on-background flex">
      <Sidebar madrasaName={data?.madrasa_settings.madrasa_name} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile compact brand bar */}
        <div className="no-print md:hidden bg-primary text-on-primary px-gutter-md py-2.5 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <LogoMark variant="emerald" sizeClass="w-8 h-8" alt="Markazi Eidgah Sharif Logo" />
            <span className="font-display text-title-md text-on-primary truncate">
              {data?.madrasa_settings.madrasa_name || 'Markazi Eidgah Sharif'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            {user && (
              <span className="font-label text-label-sm text-accent-container whitespace-nowrap">
                {getRoleUrduLabel(user.role)}
              </span>
            )}
          </div>
        </div>

        <OfflineIndicator />

        <main className="flex-1 p-gutter-md md:p-gutter-lg lg:p-gutter-xl pb-24 md:pb-gutter-xl">
          <div className="max-w-[1200px] mx-auto flex flex-col gap-gutter-lg">{children}</div>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
