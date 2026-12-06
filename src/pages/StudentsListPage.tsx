import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMadrasaData } from '../hooks/useMadrasaData';
import { useRole } from '../hooks/useRole';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusChip } from '../components/ui/StatusChip';
import { ContactButtons } from '../components/ui/ContactButtons';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { calculatePayableFee, formatRs } from '../utils/finance';
import { getLocalMonthStart } from '../utils/date';

export function StudentsListPage() {
  const { data, isLoading, error, refetch } = useMadrasaData();
  const { canAddEditStudents, canFeesAndAccounts } = useRole();
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');

  const monthStart = getLocalMonthStart();

  const paidStudentIds = useMemo(() => {
    const set = new Set<string>();
    if (!data) return set;
    for (const p of data.fee_payments) {
      if (p.fee_month === monthStart) set.add(p.student_id);
    }
    return set;
  }, [data, monthStart]);

  const filteredStudents = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.students
      .filter((s) => s.is_active)
      .filter((s) => (selectedClass === 'all' ? true : s.class_id === selectedClass))
      .filter((s) => {
        if (!q) return true;
        return (
          s.full_name.toLowerCase().includes(q) ||
          s.father_name.toLowerCase().includes(q) ||
          s.admission_no.toLowerCase().includes(q)
        );
      });
  }, [data, search, selectedClass]);

  if (isLoading) return <LoadingState message="Talba ki fehrist load ho rahi hai..." />;
  if (error || !data) {
    return (
      <EmptyState
        title="Talba load nahi ho sake"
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

  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="طلبہ کی فہرست"
        subtitle={`Talba (${filteredStudents.length} active)`}
        actions={
          canAddEditStudents ? (
            <Link
              to="/students/new"
              className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                person_add
              </span>
              <span>Naya talib</span>
            </Link>
          ) : undefined
        }
      />

      {/* Search & Class Filter */}
      <section className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card flex flex-col gap-gutter-md">
        <div className="relative flex items-center">
          <span
            className="material-symbols-outlined text-on-surface-variant text-[20px] absolute left-3 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            aria-label="Talba talash karein"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Naam, walid ka naam ya admission number (e.g. A-014)..."
            className="w-full min-h-[44px] pl-10 pr-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:ring-2 focus:ring-primary-ink/20 focus:outline-none font-body text-body-md"
          />
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs" role="tablist" aria-label="Class filter">
          <button
            type="button"
            role="tab"
            aria-selected={selectedClass === 'all'}
            onClick={() => setSelectedClass('all')}
            className={`min-h-[40px] px-gutter-md rounded-full font-label text-label-md border transition-colors whitespace-nowrap shrink-0 ${
              selectedClass === 'all'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-variant text-on-surface border-outline hover:border-primary-ink'
            }`}
          >
            Sab
          </button>
          {data.classes.map((cls) => (
            <button
              key={cls.id}
              type="button"
              role="tab"
              aria-selected={selectedClass === cls.id}
              onClick={() => setSelectedClass(cls.id)}
              className={`min-h-[40px] px-gutter-md rounded-full font-label text-label-md border transition-colors whitespace-nowrap shrink-0 ${
                selectedClass === cls.id
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-variant text-on-surface border-outline hover:border-primary-ink'
              }`}
            >
              {cls.name}
            </button>
          ))}
        </div>
      </section>

      {filteredStudents.length === 0 ? (
        <EmptyState
          title="Abhi koi talib shamil nahi"
          subtitle="Search filter badlein ya naya talib shamil karein."
          icon="groups"
          action={
            canAddEditStudents ? (
              <Link
                to="/students/new"
                className="inline-flex items-center gap-1 min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
              >
                <span className="material-symbols-outlined text-[18px]">person_add</span>
                <span>Naya talib</span>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block bg-surface rounded-lg border border-outline noor-shadow-card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline bg-surface-variant/60 text-on-surface-variant">
                  <th className="px-gutter-md py-3 font-label text-label-sm">Admission #</th>
                  <th className="px-gutter-md py-3 font-label text-label-sm">Talib o Walid</th>
                  <th className="px-gutter-md py-3 font-label text-label-sm">Class</th>
                  {canFeesAndAccounts && (
                    <th className="px-gutter-md py-3 font-label text-label-sm">Fees</th>
                  )}
                  <th className="px-gutter-md py-3 font-label text-label-sm text-right">Rabta / Tafseel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {filteredStudents.map((st) => {
                  const payable = calculatePayableFee(st.monthly_fee, st.discount);
                  const isPaid = paidStudentIds.has(st.id) || payable === 0;
                  const clsName = classMap.get(st.class_id) || '';
                  return (
                    <tr key={st.id} className="hover:bg-surface-variant/40 transition-colors">
                      <td className="px-gutter-md py-3 font-label text-label-md text-primary-ink tabular-nums whitespace-nowrap">
                        {st.admission_no}
                      </td>
                      <td className="px-gutter-md py-3">
                        <Link
                          to={`/students/${st.id}`}
                          className="font-title text-title-md text-on-surface hover:text-primary-ink block"
                        >
                          {st.full_name}
                        </Link>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          Walid: {st.father_name}
                        </span>
                      </td>
                      <td className="px-gutter-md py-3 font-label text-label-md text-on-surface">
                        {clsName}
                      </td>
                      {canFeesAndAccounts && (
                        <td className="px-gutter-md py-3">
                          <div className="flex items-center gap-2">
                            <StatusChip
                              label={isPaid ? 'Ada' : 'Baqaya'}
                              tone={isPaid ? 'success' : 'error'}
                              icon={isPaid ? 'check_circle' : 'schedule'}
                            />
                            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                              {formatRs(payable)}
                            </span>
                          </div>
                        </td>
                      )}
                      <td className="px-gutter-md py-3">
                        <div className="flex items-center justify-end gap-gutter-xs">
                          <ContactButtons
                            compact
                            phone={st.phone}
                            studentName={st.full_name}
                            whatsappEnabled={st.whatsapp_enabled}
                            whatsappMessage={`Assalamu alaikum ${st.father_name} sahab, ${data.madrasa_settings.madrasa_name} se rabta kar rahe hain.`}
                            countryCode={data.madrasa_settings.country_code}
                          />
                          <Link
                            to={`/students/${st.id}`}
                            aria-label={`${st.full_name} profile`}
                            className="inline-flex items-center justify-center min-h-[44px] px-3 rounded-md border border-outline bg-surface hover:bg-primary-container hover:text-primary-ink font-label text-label-sm whitespace-nowrap"
                          >
                            Profile
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden flex flex-col gap-gutter-sm">
            {filteredStudents.map((st) => {
              const payable = calculatePayableFee(st.monthly_fee, st.discount);
              const isPaid = paidStudentIds.has(st.id) || payable === 0;
              const clsName = classMap.get(st.class_id) || '';
              return (
                <article
                  key={st.id}
                  className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-label text-label-sm text-primary-ink tabular-nums">
                        {st.admission_no} • {clsName}
                      </span>
                      <Link
                        to={`/students/${st.id}`}
                        className="block font-title text-title-md text-on-surface hover:text-primary-ink"
                      >
                        {st.full_name}
                      </Link>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        Walid: {st.father_name}
                      </p>
                    </div>
                    {canFeesAndAccounts && (
                      <StatusChip label={isPaid ? 'Ada' : 'Baqaya'} tone={isPaid ? 'success' : 'error'} />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-gutter-xs border-t border-outline">
                    <ContactButtons
                      compact
                      phone={st.phone}
                      studentName={st.full_name}
                      whatsappEnabled={st.whatsapp_enabled}
                      whatsappMessage={`Assalamu alaikum ${st.father_name} sahab, ${data.madrasa_settings.madrasa_name} se rabta kar rahe hain.`}
                      countryCode={data.madrasa_settings.country_code}
                    />
                    <Link
                      to={`/students/${st.id}`}
                      className="inline-flex items-center justify-center min-h-[44px] px-3 rounded-md border border-outline font-label text-label-sm text-primary-ink"
                    >
                      Tafseel
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Mobile Floating + CTA (admin only) */}
      {canAddEditStudents && (
        <Link
          to="/students/new"
          aria-label="Naya talib shamil karein"
          className="md:hidden fixed bottom-20 right-4 z-20 w-14 h-14 rounded-full bg-primary text-on-primary shadow-lg flex items-center justify-center hover:bg-primary-dark"
        >
          <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
            add
          </span>
        </Link>
      )}
    </div>
  );
}
