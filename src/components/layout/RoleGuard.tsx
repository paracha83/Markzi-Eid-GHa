import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { isRoleAllowed } from '../../hooks/useRole';
import type { AppRole } from '../../types/database';
import { AppShell } from './AppShell';
import { LoadingState } from '../ui/LoadingState';
import { DatabaseUnavailable } from '../ui/DatabaseUnavailable';

interface RoleGuardProps {
  allowedRoles: AppRole[];
  children: React.ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user, loading, configured } = useAuth();

  if (!configured) {
    return <DatabaseUnavailable />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-gutter-md">
        <LoadingState message="Account check ho raha hai..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.is_active) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-gutter-md">
        <div className="max-w-md w-full bg-surface rounded-lg border border-outline p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
            block
          </span>
          <h1 className="font-headline text-headline-sm text-on-surface">Account Faal Nahi Hai</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Aap ka account faal nahi hai. Mohtamim se rabta karein.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
          >
            Login par wapas jayein
          </Link>
        </div>
      </div>
    );
  }

  if (!isRoleAllowed(user.role, allowedRoles)) {
    return (
      <AppShell>
        <div className="bg-surface rounded-lg border border-outline p-gutter-xl text-center flex flex-col items-center gap-gutter-md max-w-lg mx-auto my-gutter-xl">
          <div className="w-14 h-14 rounded-full bg-error-container text-error flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              lock
            </span>
          </div>
          <h1 className="font-headline text-headline-sm text-on-surface">Ijazat Mehdood Hai</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Aap ko is page ki ijazat nahi. Barae meherbani Dashboard par wapas jayein.
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md"
          >
            Dashboard par jayein
          </Link>
        </div>
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}
