import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useMadrasaData } from '../hooks/useMadrasaData';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { StatCard } from '../components/ui/StatCard';
import { calculateMonthlyFeeSummary, calculateMonthlyAccountsSummary, formatRs } from '../utils/finance';
import { getLocalMonthStart, getLocalDateString } from '../utils/date';

const adminLinks = [
  { to: '/students', icon: 'groups', title: 'Talba Management', detail: 'Students add, update aur profiles manage karein.' },
  { to: '/teachers', icon: 'badge', title: 'Teachers Management', detail: 'Teachers aur unki assignments manage karein.' },
  { to: '/attendance', icon: 'fact_check', title: 'Attendance Control', detail: 'Students ki daily attendance dekhein.' },
  { to: '/fees', icon: 'payments', title: 'Fees & Receipts', detail: 'Fee collection aur receipts manage karein.' },
  { to: '/donations', icon: 'volunteer_activism', title: 'Donations', detail: 'Chanda aur donation records dekhein.' },
  { to: '/expenses', icon: 'account_balance_wallet', title: 'Expenses & Accounts', detail: 'Madrasa ke expenses aur accounts.' },
  { to: '/reports', icon: 'analytics', title: 'Reports Center', detail: 'Academic aur financial reports.' },
  { to: '/settings', icon: 'manage_accounts', title: 'Users & Settings', detail: 'Admin/teacher accounts, roles, permissions aur system settings.' },
];

export function AdminDashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useMadrasaData();

  if (isLoading) return <LoadingState message="Admin dashboard load ho raha hai..." />;
  if (error || !data) {
    return <EmptyState title="Admin dashboard load nahi ho saka" subtitle={error instanceof Error ? error.message : 'Database se rabta dobara check karein.'} icon="error" action={<button type="button" onClick={() => void refetch()} className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary">Dobara koshish karein</button>} />;
  }

  const month = getLocalMonthStart();
  const today = getLocalDateString();
  const fees = calculateMonthlyFeeSummary(data.students, data.fee_payments, month);
  const accounts = calculateMonthlyAccountsSummary(data.fee_payments, data.donations, data.expenses, month.slice(0, 7));
  const activeStudents = data.students.filter((student) => student.is_active).length;
  const activeTeachers = data.teachers.filter((teacher) => teacher.is_active).length;
  const presentToday = data.attendance.filter((record) => record.attendance_date === today && record.status === 'present').length;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-sm text-primary-ink">SECURE ADMINISTRATION</p>
          <h1 className="font-headline text-headline-lg text-on-background">Admin Panel</h1>
          <p className="font-body text-body-md text-on-surface-variant">Assalamu alaikum, {user?.full_name || 'Admin'} — madrasa ka central control panel.</p>
        </div>
        <Link to="/settings" className="inline-flex items-center gap-2 min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-md">
          <span className="material-symbols-outlined" aria-hidden="true">manage_accounts</span>
          Users & Settings
        </Link>
      </header>

      <section aria-label="Madrasa overview" className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <StatCard label="Active Students" value={activeStudents} tone="primary" />
        <StatCard label="Active Teachers" value={activeTeachers} tone="accent" />
        <StatCard label="Present Today" value={presentToday} tone="success" />
        <StatCard label="Fees Collected This Month" value={formatRs(fees.totalCollected)} tone="success" />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        <StatCard label="Expected Fees" value={formatRs(fees.totalExpected)} />
        <StatCard label="Pending Fees" value={formatRs(fees.totalPending)} tone="warning" />
        <StatCard label="Net Operational Balance" value={formatRs(accounts.netBalance)} tone={accounts.netBalance < 0 ? 'error' : 'success'} />
      </section>

      <section className="flex flex-col gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">Administration & Management</h2>
          <p className="font-body text-body-sm text-on-surface-variant">Har module ke dedicated page par jane ke liye select karein.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
          {adminLinks.map((item) => (
            <Link key={item.to} to={item.to} className="group bg-surface border border-outline rounded-lg p-gutter-md flex gap-gutter-md hover:border-primary hover:bg-primary-container/20 transition-colors">
              <span className="material-symbols-outlined text-[28px] text-primary-ink" aria-hidden="true">{item.icon}</span>
              <span className="min-w-0">
                <span className="block font-title text-title-md text-on-surface group-hover:text-primary-ink">{item.title}</span>
                <span className="block font-body text-body-sm text-on-surface-variant mt-1">{item.detail}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-outline bg-surface p-gutter-md">
        <h2 className="font-title text-title-md text-on-surface">Security reminder</h2>
        <p className="font-body text-body-sm text-on-surface-variant mt-1">Admin access Supabase profile role aur Row Level Security se control hota hai. Kisi user ko admin role sirf verified owner/admin approval ke baad dein. Frontend par link hide hona database security ka replacement nahi hai.</p>
      </section>
    </div>
  );
}
