import { NavLink, useNavigate } from 'react-router-dom';
import { LogoMark } from '../ui/LogoMark';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { getRoleUrduLabel, useAuth } from '../../hooks/useAuth';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { isRoleAllowed } from '../../hooks/useRole';
import type { AppRole } from '../../types/database';

export interface NavItemConfig {
  to: string;
  label: string;
  icon: string;
  roles: AppRole[];
}

export const ALL_NAV_ITEMS: NavItemConfig[] = [
  { to: '/admin', label: 'Admin Panel', icon: 'admin_panel_settings', roles: ['admin'] },
  { to: '/dashboard', label: 'Dashboard', icon: 'home', roles: ['admin', 'teacher', 'accountant'] },
  { to: '/attendance', label: 'Hazri', icon: 'fact_check', roles: ['admin', 'teacher'] },
  { to: '/absent-follow-up', label: 'Ghair Hazir Rabta', icon: 'phone_in_talk', roles: ['admin', 'teacher'] },
  { to: '/students', label: 'Talba', icon: 'groups', roles: ['admin', 'teacher', 'accountant'] },
  { to: '/sabaq', label: 'Sabaq', icon: 'menu_book', roles: ['admin', 'teacher'] },
  { to: '/fees', label: 'Fees', icon: 'payments', roles: ['admin', 'accountant'] },
  { to: '/teachers', label: 'Asatiza', icon: 'badge', roles: ['admin'] },
  { to: '/exams', label: 'Imtihan', icon: 'assignment', roles: ['admin', 'teacher'] },
  { to: '/time-table', label: 'Time Table', icon: 'calendar_month', roles: ['admin', 'teacher'] },
  { to: '/announcements', label: 'Elanat', icon: 'campaign', roles: ['admin', 'teacher', 'accountant'] },
  { to: '/donations', label: 'Chanda', icon: 'volunteer_activism', roles: ['admin', 'accountant'] },
  { to: '/expenses', label: 'Kharchay', icon: 'account_balance_wallet', roles: ['admin', 'accountant'] },
  { to: '/reports', label: 'Reports', icon: 'analytics', roles: ['admin', 'teacher', 'accountant'] },
  { to: '/settings', label: 'Settings', icon: 'settings', roles: ['admin'] },
];

export function Sidebar({ madrasaName }: { madrasaName?: string }) {
  const { user, logout } = useAuth();
  const { isOnline } = useOnlineStatus();
  const navigate = useNavigate();
  const allowedItems = ALL_NAV_ITEMS.filter((item) => isRoleAllowed(user?.role, item.roles));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <aside className="no-print hidden md:flex md:w-20 lg:w-64 shrink-0 min-h-screen bg-primary text-on-primary flex-col justify-between p-gutter-sm lg:p-gutter-md sticky top-0 h-screen overflow-y-auto">
      <div className="flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-sm pb-gutter-md border-b border-on-primary/15 justify-center lg:justify-start">
          <LogoMark variant="emerald" sizeClass="w-11 h-11" alt="Markazi Eidgah Sharif Logo" />
          <div className="hidden lg:block min-w-0">
            <span className="block font-display text-title-md text-on-primary truncate">
              {madrasaName || 'Markazi Eidgah Sharif'}
            </span>
            <span className="block font-label text-label-sm text-accent-container truncate">
              {user ? `${getRoleUrduLabel(user.role)} Portal` : 'Portal'}
              {!isOnline ? ' • Offline' : ''}
            </span>
          </div>
        </div>

        <nav aria-label="Sidebar Navigation" className="flex flex-col gap-1">
          {allowedItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              className={({ isActive }) =>
                `flex items-center justify-center lg:justify-start gap-gutter-sm min-h-[44px] px-2.5 lg:px-gutter-sm rounded-md font-label text-label-md transition-colors duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-accent text-on-accent font-semibold'
                    : 'text-on-primary hover:bg-primary-dark'
                }`
              }
            >
              <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                {item.icon}
              </span>
              <span className="hidden lg:inline truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-2 mt-gutter-md shrink-0">
        <PWAInstallButton variant="sidebar" />
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex items-center justify-center lg:justify-start gap-gutter-sm min-h-[44px] px-2.5 lg:px-gutter-sm rounded-md text-on-primary/85 hover:bg-primary-dark font-label text-label-md transition-colors duration-150 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            logout
          </span>
          <span className="hidden lg:inline">Logout</span>
        </button>
      </div>
    </aside>
  );
}
