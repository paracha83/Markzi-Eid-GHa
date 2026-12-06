import { Link } from 'react-router-dom';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { useToast } from '../hooks/useToast';
import { StatCard } from '../components/ui/StatCard';
import { ContactButtons } from '../components/ui/ContactButtons';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { computeAttendanceSummary } from '../utils/studentRules';
import { calculateMonthlyFeeSummary, formatRs } from '../utils/finance';
import { interpolateMessageTemplate } from '../utils/whatsapp';
import { filterStudentsForRole, getAllowedClassesForUser } from '../utils/roleScope';
import { madrasaApi } from '../services/api';
import {
  formatHijriDate,
  formatReadableDate,
  getLocalDateString,
  getLocalMonthStart,
  shiftLocalDays,
} from '../utils/date';
import type { ContactMethod } from '../types/database';

export function DashboardPage() {
  const { data, isLoading, error, refetch } = useMadrasaData();
  const invalidate = useInvalidateMadrasa();
  const { user } = useAuth();
  const { role, canAttendanceAndSabaq, canAddEditStudents, canFeesAndAccounts } = useRole();
  const { showToast } = useToast();

  if (isLoading) return <LoadingState message="Dashboard load ho raha hai..." />;
  if (error || !data) {
    return (
      <EmptyState
        title="Dashboard load nahi ho saka"
        subtitle={error instanceof Error ? error.message : 'Dobara koshish karein'}
        icon="error"
        action={
          <button
            type="button"
            onClick={() => refetch()}
            className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
          >
            Dobara koshish karein
          </button>
        }
      />
    );
  }

  const today = getLocalDateString();
  const monthStart = getLocalMonthStart();
  const allowedClasses = getAllowedClassesForUser(user?.id, role, data.teachers, data.classes);
  const allowedClassIds = allowedClasses.map((c) => c.id);
  const scopedStudents = filterStudentsForRole(data.students, role, allowedClassIds);

  const summary = computeAttendanceSummary(scopedStudents, data.attendance, today);
  const feeSummary = calculateMonthlyFeeSummary(data.students, data.fee_payments, monthStart);
  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));
  const activeStudents = scopedStudents.filter((s) => s.is_active);

  // Absent students today
  const absentTodayIds = new Set(
    data.attendance
      .filter((a) => a.attendance_date === today && a.status === 'absent')
      .map((a) => a.student_id),
  );
  const absentStudents = activeStudents.filter((s) => absentTodayIds.has(s.id));

  // 7-day trend
  const trendDays = [-6, -5, -4, -3, -2, -1, 0].map((offset) => {
    const iso = shiftLocalDays(offset);
    const s = computeAttendanceSummary(scopedStudents, data.attendance, iso);
    const dObj = new Date(`${iso}T00:00:00`);
    const label = offset === 0 ? 'Aaj' : dObj.toLocaleDateString('en-US', { weekday: 'short' });
    return { iso, label, pct: s.percentage };
  });

  // Ring math (r = 32 -> circumference ~ 201)
  const circumference = 2 * Math.PI * 32;
  const dashOffset = circumference - (summary.percentage / 100) * circumference;

  const handleContact = async (studentId: string, method: ContactMethod) => {
    try {
      await madrasaApi.logAbsenceContact(studentId, today, method, user?.id ?? null);
      await invalidate();
      showToast(method === 'whatsapp' ? 'WhatsApp rabta darj ho gaya' : 'Call rabta darj ho gaya');
    } catch {
      // Non-blocking log
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header & Quick Actions */}
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-1">
            <span dir="rtl" lang="ur" className="font-urdu text-urdu-md md:text-urdu-lg text-primary-ink">
              السلام علیکم،
            </span>
            <span dir="ltr" className="font-headline text-headline-md text-on-background">
              {user?.full_name || 'Mohtamim Sahab'}
            </span>
          </h1>
          <p className="font-body text-body-md text-on-surface-variant tabular-nums">
            {formatReadableDate(today)} • {formatHijriDate()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {canAttendanceAndSabaq && (
            <Link
              to="/attendance"
              className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                fact_check
              </span>
              <span>Hazri lagayein</span>
            </Link>
          )}
          {canAddEditStudents && (
            <Link
              to="/students/new"
              className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-surface text-primary-ink border border-primary-ink hover:bg-primary-container font-label text-label-md whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                person_add
              </span>
              <span>Talib shamil karein</span>
            </Link>
          )}
          {canFeesAndAccounts && (
            <Link
              to="/fees"
              className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-surface text-on-surface border border-outline hover:bg-surface-variant font-label text-label-md whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                payments
              </span>
              <span>Fees dekhein</span>
            </Link>
          )}
        </div>
      </header>

      {/* 4 Stat Cards with Mihrab-Arch Top */}
      <section aria-label="Aaj ke Aham Numbers" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <StatCard label="Kul Talba" value={summary.totalActive} tone="primary" />
        <StatCard label="Hazir" value={summary.present} tone="success" />
        <StatCard label="Ghair Hazir" value={summary.absent} tone="error" />
        <StatCard label="Chutti" value={summary.leave} tone="warning" />
      </section>

      {/* Accountant Financial Quick Strip (if accountant or admin) */}
      {canFeesAndAccounts && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <StatCard label="Mahana Kul Fees" value={formatRs(feeSummary.totalExpected)} tone="primary" />
          <StatCard
            label="Wasool Shuda"
            value={formatRs(feeSummary.totalCollected)}
            sublabel={`${feeSummary.paidCount} talba ada`}
            tone="success"
          />
          <StatCard
            label="Baqaya Fees"
            value={formatRs(feeSummary.totalPending)}
            sublabel={`${feeSummary.pendingCount} talba baqaya`}
            tone="error"
          />
        </section>
      )}

      {/* 2-Column Analytics + Class Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-stretch">
        <div className="lg:col-span-2 bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 80 80" className="w-24 h-24 -rotate-90" aria-hidden="true">
                <circle cx="40" cy="40" r="32" fill="none" stroke="var(--nm-outline)" strokeWidth="8" />
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="var(--nm-primary-ink)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span className="absolute font-headline text-headline-sm text-primary-ink tabular-nums">
                {summary.percentage}%
              </span>
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-on-surface tabular-nums">
                {summary.percentage}% Aaj ki hazri
              </h2>
              <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                {summary.present} of {summary.totalActive} talba present • 7-Day Trend
              </p>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-gutter-sm md:gap-gutter-md items-end h-28 pt-gutter-md border-t border-outline">
            {trendDays.map((day, idx) => (
              <div key={day.iso} className="flex flex-col items-center gap-1 h-full justify-end">
                <div
                  title={`${day.label}: ${day.pct}%`}
                  style={{ height: `${Math.max(8, day.pct)}%` }}
                  className={`w-6 md:w-8 rounded-t-sm transition-all ${
                    idx === trendDays.length - 1 ? 'bg-primary' : 'bg-primary/75'
                  }`}
                />
                <span
                  className={`font-label text-label-sm ${
                    idx === trendDays.length - 1 ? 'text-primary-ink font-semibold' : 'text-on-surface-variant'
                  }`}
                >
                  {day.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-on-surface">Class ke hisab se</h2>
          <div className="divide-y divide-outline">
            {allowedClasses.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant py-gutter-sm">
                Abhi koi class tafweez nahi ki gayi.
              </p>
            ) : (
              allowedClasses.map((cls) => {
                const clsSum = computeAttendanceSummary(scopedStudents, data.attendance, today, cls.id);
                return (
                  <div key={cls.id} className="py-gutter-sm flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-on-surface">{cls.name}</span>
                    <span className="font-label text-label-sm text-on-success-container bg-success-container px-2.5 py-0.5 rounded-full tabular-nums">
                      {clsSum.present} / {clsSum.totalActive}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Ghair hazir talba */}
      {canAttendanceAndSabaq && (
        <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-on-surface">Ghair hazir talba</h2>
            <Link to="/absent-follow-up" className="font-label text-label-md text-primary-ink hover:underline">
              Sab dekhein
            </Link>
          </div>

          {absentStudents.length === 0 ? (
            <p className="font-body text-body-md text-on-success-container bg-success-container px-gutter-md py-gutter-sm rounded-md">
              Aaj koi ghair hazir nahi, Alhamdulillah
            </p>
          ) : (
            <div className="divide-y divide-outline">
              {absentStudents.slice(0, 5).map((st) => {
                const clsName = classMap.get(st.class_id) || '';
                const waMsg = interpolateMessageTemplate(data.madrasa_settings.wa_absent_template, {
                  father: st.father_name,
                  student: st.full_name,
                  class: clsName,
                  date: formatReadableDate(today),
                  madrasa: data.madrasa_settings.madrasa_name,
                });
                return (
                  <div
                    key={st.id}
                    className="py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                  >
                    <div>
                      <Link
                        to={`/students/${st.id}`}
                        className="font-title text-title-md text-on-surface hover:text-primary-ink"
                      >
                        {st.full_name}
                      </Link>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {clsName} • Walid: {st.father_name}
                      </p>
                    </div>
                    <ContactButtons
                      phone={st.phone}
                      studentName={st.full_name}
                      whatsappEnabled={st.whatsapp_enabled}
                      whatsappMessage={waMsg}
                      countryCode={data.madrasa_settings.country_code}
                      onContact={(method) => handleContact(st.id, method)}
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
