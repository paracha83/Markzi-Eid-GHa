import React from 'react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="alert"
      className="no-print bg-warning-container text-on-warning-container border-b border-warning/30 px-gutter-md py-2 flex flex-wrap items-center justify-center gap-2 font-label text-label-md"
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
        wifi_off
      </span>
      <span>Internet nahi hai — baraye meherbani internet connection check karein</span>
    </div>
  );
};
