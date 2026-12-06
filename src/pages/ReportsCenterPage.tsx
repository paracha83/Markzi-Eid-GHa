import { useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useMadrasaData } from '../hooks/useMadrasaData';
import { useRole } from '../hooks/useRole';
import { PageHeader } from '../components/ui/PageHeader';
import { LoadingState } from '../components/ui/LoadingState';
import { StatusChip } from '../components/ui/StatusChip';
import {
  calculateMonthlyAccountsSummary,
  calculateMonthlyFeeSummary,
  calculatePayableFee,
  formatRs,
  summarizeDonationsWithZakatIsolation,
} from '../utils/finance';
import { filterStudentsForRole, getAllowedClassesForUser } from '../utils/roleScope';
import { formatMonthLabel, getLocalDateString, getLocalMonthStart } from '../utils/date';

type ReportKind = 'hazri' | 'fees' | 'baqaya' | 'chanda' | 'kharcha' | 'ustad' | 'sabaq';

export function ReportsCenterPage() {
  const { data, isLoading } = useMadrasaData();
  const { user } = useAuth();
  const { role } = useRole();

  const currentMonthStart = getLocalMonthStart();
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStart.slice(0, 7));
  const [selectedClassId, setSelectedClassId] = useState('all');
  const [activeReport, setActiveReport] = useState<ReportKind | null>(
    role === 'accountant' ? 'fees' : 'hazri',
  );

  const monthFeeStart = `${selectedMonth}-01`;

  const reportCards = useMemo(() => {
    const cards: Array<{ id: ReportKind; title: string; icon: string; roles: Array<'admin' | 'teacher' | 'accountant'>; tone?: 'error' | 'primary' }> = [
      { id: 'hazri', title: 'Hazri Report', icon: 'fact_check', roles: ['admin', 'teacher'] },
      { id: 'sabaq', title: 'Sabaq & Hifz Report', icon: 'menu_book', roles: ['admin', 'teacher'] },
      { id: 'fees', title: 'Fees Report', icon: 'payments', roles: ['admin', 'accountant'] },
      { id: 'baqaya', title: 'Baqaya List', icon: 'pending_actions', roles: ['admin', 'accountant'], tone: 'error' },
      { id: 'chanda', title: 'Chanda (Zakat Alag)', icon: 'volunteer_activism', roles: ['admin', 'accountant'] },
      { id: 'kharcha', title: 'Kharcha Report', icon: 'receipt_long', roles: ['admin', 'accountant'] },
      { id: 'ustad', title: 'Ustad Hazri', icon: 'badge', roles: ['admin'] },
    ];
    return cards.filter((c) => (role ? c.roles.includes(role) : false));
  }, [role]);

  if (isLoading || !data) return <LoadingState message="Reports tayyar ho rahi hain..." />;

  const allowedClasses = getAllowedClassesForUser(user?.id, role, data.teachers, data.classes);
  const allowedClassIds = allowedClasses.map((c) => c.id);
  const scopedStudents = filterStudentsForRole(data.students, role, allowedClassIds);

  const activeStudents = scopedStudents.filter(
    (s) => s.is_active && (selectedClassId === 'all' || s.class_id === selectedClassId),
  );
  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));

  const feeSummary = calculateMonthlyFeeSummary(activeStudents, data.fee_payments, monthFeeStart);
  const paidIds = new Set(
    data.fee_payments.filter((p) => p.fee_month === monthFeeStart).map((p) => p.student_id),
  );
  const pendingStudents = activeStudents.filter(
    (s) => !paidIds.has(s.id) && calculatePayableFee(s.monthly_fee, s.discount) > 0,
  );

  const monthDonations = data.donations.filter((d) => d.donation_date.startsWith(selectedMonth));
  const donationsSegregated = summarizeDonationsWithZakatIsolation(monthDonations);
  const accountsSummary = calculateMonthlyAccountsSummary(
    data.fee_payments,
    data.donations,
    data.expenses,
    selectedMonth,
  );
  const today = getLocalDateString();

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="رپورٹس سینٹر"
        subtitle={`Reports Center • ${formatMonthLabel(monthFeeStart)}`}
        actions={
          <div className="no-print flex flex-wrap items-center gap-gutter-xs">
            <input
              type="month"
              aria-label="Mahina chunein"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-sm tabular-nums"
            />
            <select
              aria-label="Class Filter"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-sm"
            >
              <option value="all">{role === 'teacher' ? 'Meri Classes' : 'Sab Classes'}</option>
              {allowedClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                print
              </span>
              <span>PDF / Print</span>
            </button>
          </div>
        }
      />

      {/* Report Selector Cards */}
      <section className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
        {reportCards.map((card) => {
          const isSelected = activeReport === card.id;
          return (
            <article
              key={card.id}
              className={`rounded-lg border p-gutter-md noor-shadow-card flex items-center justify-between gap-gutter-sm transition-colors ${
                isSelected ? 'bg-primary-container border-primary-ink' : 'bg-surface border-outline'
              }`}
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span
                  className={`material-symbols-outlined text-[24px] shrink-0 ${
                    card.tone === 'error' ? 'text-error' : 'text-primary-ink'
                  }`}
                  aria-hidden="true"
                >
                  {card.icon}
                </span>
                <h2 className="font-title text-title-md text-on-surface truncate">{card.title}</h2>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveReport(card.id)}
                  className="min-h-[40px] px-3 rounded-sm bg-primary text-on-primary font-label text-label-sm"
                >
                  Dekhein
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveReport(card.id);
                    setTimeout(() => window.print(), 100);
                  }}
                  className="min-h-[40px] px-2.5 rounded-sm bg-surface text-primary-ink border border-primary-ink font-label text-label-sm"
                >
                  PDF
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Active Report Detail Panel */}
      {activeReport && (
        <section className="print-only-card bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-primary-ink">
                {reportCards.find((c) => c.id === activeReport)?.title}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                {data.madrasa_settings.madrasa_name} • {formatMonthLabel(monthFeeStart)}
              </p>
            </div>
            <StatusChip label={`${activeStudents.length} Talba`} tone="primary" />
          </div>

          {activeReport === 'hazri' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-outline font-label text-label-sm text-on-surface-variant">
                    <th className="py-2 pr-3">Roll #</th>
                    <th className="py-2 px-3">Talib</th>
                    <th className="py-2 px-3">Class</th>
                    <th className="py-2 px-3 text-center">Hazir</th>
                    <th className="py-2 px-3 text-center">Ghair Hazir</th>
                    <th className="py-2 pl-3 text-right">Rukhsat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {activeStudents.map((s) => {
                    const recs = data.attendance.filter(
                      (a) => a.student_id === s.id && a.attendance_date.startsWith(selectedMonth),
                    );
                    const p = recs.filter((a) => a.status === 'present').length;
                    const ab = recs.filter((a) => a.status === 'absent').length;
                    const lv = recs.filter((a) => a.status === 'leave').length;
                    return (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-label text-label-sm text-primary-ink">{s.admission_no}</td>
                        <td className="py-2.5 px-3 font-title text-title-md text-on-surface">{s.full_name}</td>
                        <td className="py-2.5 px-3 font-body text-body-sm text-on-surface-variant">
                          {classMap.get(s.class_id) || ''}
                        </td>
                        <td className="py-2.5 px-3 text-center text-on-success-container font-label">{p}</td>
                        <td className="py-2.5 px-3 text-center text-error font-label">{ab}</td>
                        <td className="py-2.5 pl-3 text-right text-on-warning-container font-label">{lv}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'sabaq' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-outline font-label text-label-sm text-on-surface-variant">
                    <th className="py-2 pr-3">Talib</th>
                    <th className="py-2 px-3">Class</th>
                    <th className="py-2 px-3">Paras</th>
                    <th className="py-2 pl-3">Aakhri Sabaq</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {activeStudents.map((s) => {
                    const latest = data.sabaq_records.find((r) => r.student_id === s.id);
                    return (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-title text-title-md text-on-surface">
                          {s.full_name} ({s.admission_no})
                        </td>
                        <td className="py-2.5 px-3 font-body text-body-sm text-on-surface-variant">
                          {classMap.get(s.class_id) || ''}
                        </td>
                        <td className="py-2.5 px-3 font-label text-label-md text-primary-ink">{s.paras_completed}/30</td>
                        <td className="py-2.5 pl-3 font-body text-body-sm text-on-surface">
                          {latest ? latest.sabaq : 'Abhi darj nahi'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'fees' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md tabular-nums">
              <div className="rounded-md bg-primary-container/50 border border-outline p-gutter-md">
                <span className="font-label text-label-sm text-on-surface-variant">Kul Mutawaqqo</span>
                <p className="font-headline text-headline-sm text-primary-ink mt-1">{formatRs(feeSummary.totalExpected)}</p>
              </div>
              <div className="rounded-md bg-success-container border border-success/20 p-gutter-md">
                <span className="font-label text-label-sm text-on-success-container">Wasool Shuda ({feeSummary.paidCount})</span>
                <p className="font-headline text-headline-sm text-on-success-container mt-1">{formatRs(feeSummary.totalCollected)}</p>
              </div>
              <div className="rounded-md bg-error-container border border-error/20 p-gutter-md">
                <span className="font-label text-label-sm text-on-error-container">Baqaya ({feeSummary.pendingCount})</span>
                <p className="font-headline text-headline-sm text-error mt-1">{formatRs(feeSummary.totalPending)}</p>
              </div>
            </div>
          )}

          {activeReport === 'baqaya' && (
            <div className="divide-y divide-outline">
              {pendingStudents.length === 0 ? (
                <p className="font-body text-body-md text-on-success-container">Tamam talba ki fees ada ho chuki hai.</p>
              ) : (
                pendingStudents.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-2 tabular-nums">
                    <div>
                      <p className="font-title text-title-md text-on-surface">{s.full_name}</p>
                      <span className="font-body text-body-sm text-on-surface-variant">
                        {s.admission_no} • {classMap.get(s.class_id)} • {s.phone}
                      </span>
                    </div>
                    <span className="font-headline text-headline-sm text-error">
                      {formatRs(calculatePayableFee(s.monthly_fee, s.discount))}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {activeReport === 'chanda' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md tabular-nums">
              <div className="rounded-md bg-accent-container border-2 border-accent p-gutter-md">
                <span className="font-label text-label-md text-on-accent-container font-semibold">
                  Zakat Fund (Strictly Alag)
                </span>
                <p className="font-headline text-headline-md text-on-accent-container mt-1">
                  {formatRs(donationsSegregated.zakatTotal)}
                </p>
                <span className="font-body text-body-sm text-on-accent-container/85">
                  Aam madrasa hisab mein shamil nahi
                </span>
              </div>
              <div className="rounded-md bg-primary-container/50 border border-outline p-gutter-md">
                <span className="font-label text-label-md text-primary-ink">
                  Aam Chanda (Sadqat + Atiyat + General)
                </span>
                <p className="font-headline text-headline-md text-primary-ink mt-1">
                  {formatRs(donationsSegregated.generalAndOtherTotal)}
                </p>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Sadqat {formatRs(donationsSegregated.sadqatTotal)} • Atiyat {formatRs(donationsSegregated.atiyatTotal)}
                </span>
              </div>
            </div>
          )}

          {activeReport === 'kharcha' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md tabular-nums">
              <div className="rounded-md bg-success-container border border-success/20 p-gutter-md">
                <span className="font-label text-label-sm text-on-success-container">Operational Income</span>
                <p className="font-headline text-headline-sm text-on-success-container mt-1">
                  {formatRs(accountsSummary.totalOperationalIncome)}
                </p>
              </div>
              <div className="rounded-md bg-error-container border border-error/20 p-gutter-md">
                <span className="font-label text-label-sm text-on-error-container">Kul Kharcha</span>
                <p className="font-headline text-headline-sm text-error mt-1">
                  {formatRs(accountsSummary.totalExpenses)}
                </p>
              </div>
              <div className="rounded-md bg-primary-container/60 border border-outline p-gutter-md">
                <span className="font-label text-label-sm text-primary-ink">Operational Bachat</span>
                <p className="font-headline text-headline-sm text-primary-ink mt-1">
                  {formatRs(accountsSummary.netBalance)}
                </p>
              </div>
            </div>
          )}

          {activeReport === 'ustad' && (
            <div className="divide-y divide-outline">
              {data.teachers.map((t) => {
                const ta = data.teacher_attendance.find(
                  (rec) => rec.teacher_id === t.id && rec.attendance_date === today,
                );
                const status = ta?.status || 'present';
                return (
                  <div key={t.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-title text-title-md text-on-surface">{t.full_name}</p>
                      <span className="font-body text-body-sm text-on-surface-variant">{t.subject}</span>
                    </div>
                    <StatusChip
                      label={status === 'present' ? 'Hazir' : status === 'absent' ? 'Ghair Hazir' : 'Rukhsat'}
                      tone={status === 'present' ? 'success' : status === 'absent' ? 'error' : 'warning'}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
