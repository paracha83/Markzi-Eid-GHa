import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { isRoleAllowed } from '../../hooks/useRole';
import { ALL_NAV_ITEMS } from './Sidebar';

export function BottomNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const role = user?.role;
  const primaryTabs =
    role === 'teacher'
      ? [
          { to: '/dashboard', label: 'Home', icon: 'home' },
          { to: '/attendance', label: 'Hazri', icon: 'fact_check' },
          { to: '/students', label: 'Talba', icon: 'groups' },
          { to: '/sabaq', label: 'Sabaq', icon: 'menu_book' },
        ]
      : role === 'accountant'
        ? [
            { to: '/dashboard', label: 'Home', icon: 'home' },
            { to: '/students', label: 'Talba', icon: 'groups' },
            { to: '/fees', label: 'Fees', icon: 'payments' },
            { to: '/donations', label: 'Chanda', icon: 'volunteer_activism' },
          ]
        : [
            { to: '/dashboard', label: 'Home', icon: 'home' },
            { to: '/attendance', label: 'Hazri', icon: 'fact_check' },
            { to: '/students', label: 'Talba', icon: 'groups' },
            { to: '/fees', label: 'Fees', icon: 'payments' },
          ];

  const primaryPaths = new Set(primaryTabs.map((t) => t.to));
  const secondaryItems = ALL_NAV_ITEMS.filter(
    (item) => isRoleAllowed(role, item.roles) && !primaryPaths.has(item.to),
  );

  const handleLogout = async () => {
    setMoreOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <>
      {moreOpen && (
        <div
          className="no-print md:hidden fixed inset-0 z-40 bg-primary-dark/60 flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="w-full bg-surface border-t border-outline rounded-t-xl p-gutter-md pb-20 max-h-[75vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-outline mb-gutter-sm">
              <h2 className="font-headline text-headline-sm text-primary-ink">Mazeed Safhat</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Menu band karein"
                className="inline-flex items-center justify-center w-11 h-11 rounded-md text-on-surface-variant hover:bg-surface-variant"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-gutter-xs">
              {secondaryItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-gutter-sm min-h-[44px] px-gutter-sm rounded-md border font-label text-label-md ${
                      isActive
                        ? 'bg-primary-container text-primary-ink border-primary-ink/30'
                        : 'bg-surface-variant/60 text-on-surface border-outline hover:bg-surface-variant'
                    }`
                  }
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="col-span-2 mt-gutter-xs flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-sm rounded-md bg-error-container text-on-error-container border border-error/20 font-label text-label-md"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  logout
                </span>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Primary Navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-outline px-gutter-xs py-1 grid grid-cols-5"
      >
        {primaryTabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            onClick={() => setMoreOpen(false)}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-h-[48px] rounded-sm transition-colors ${
                isActive ? 'text-primary-ink font-semibold' : 'text-on-surface-variant hover:text-primary-ink'
              }`
            }
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {tab.icon}
            </span>
            <span className="font-label text-label-sm">{tab.label}</span>
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          className={`flex flex-col items-center justify-center min-h-[48px] rounded-sm transition-colors ${
            moreOpen ? 'text-primary-ink font-semibold' : 'text-on-surface-variant hover:text-primary-ink'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            menu
          </span>
          <span className="font-label text-label-sm">More</span>
        </button>
      </nav>
    </>
  );
}
