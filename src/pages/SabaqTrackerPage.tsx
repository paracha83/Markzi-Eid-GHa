import { useEffect, useMemo, useState } from 'react';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { filterStudentsForRole, getAllowedClassesForUser } from '../utils/roleScope';
import { getLocalDateString } from '../utils/date';

interface SabaqDraft {
  sabaq: string;
  sabqi: string;
  manzil: string;
  paras_completed: number;
}

export function SabaqTrackerPage() {
  const { data, isLoading } = useMadrasaData();
  const invalidate = useInvalidateMadrasa();
  const { user } = useAuth();
  const { role, isAdmin } = useRole();
  const { showToast } = useToast();

  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString());
  const [selectedClass, setSelectedClass] = useState('all');
  const [drafts, setDrafts] = useState<Record<string, SabaqDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const allowedClasses = useMemo(() => {
    if (!data) return [];
    return getAllowedClassesForUser(user?.id, role, data.teachers, data.classes);
  }, [data, user?.id, role]);

  const allowedClassIds = useMemo(
    () => allowedClasses.map((c) => c.id),
    [allowedClasses],
  );

  const scopedStudents = useMemo(() => {
    if (!data) return [];
    return filterStudentsForRole(data.students, role, allowedClassIds);
  }, [data, role, allowedClassIds]);

  useEffect(() => {
    if (!data) return;
    const next: Record<string, SabaqDraft> = {};
    for (const s of scopedStudents.filter((st) => st.is_active)) {
      const rec = data.sabaq_records.find(
        (r) => r.student_id === s.id && r.record_date === selectedDate,
      );
      next[s.id] = {
        sabaq: rec?.sabaq || '',
        sabqi: rec?.sabqi || '',
        manzil: rec?.manzil || '',
        paras_completed: s.paras_completed,
      };
    }
    setDrafts(next);
  }, [data, scopedStudents, selectedDate]);

  if (isLoading || !data) return <LoadingState message="Sabaq register load ho raha hai..." />;

  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));
  const students = scopedStudents
    .filter((s) => s.is_active)
    .filter((s) => (selectedClass === 'all' ? true : s.class_id === selectedClass));

  const updateDraft = (studentId: string, patch: Partial<SabaqDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], ...patch },
    }));
  };

  const handleSaveStudent = async (studentId: string) => {
    const draft = drafts[studentId];
    if (!draft) return;
    setSavingId(studentId);
    try {
      await madrasaApi.upsertSabaq(
        {
          student_id: studentId,
          record_date: selectedDate,
          sabaq: draft.sabaq,
          sabqi: draft.sabqi,
          manzil: draft.manzil,
          paras_completed: draft.paras_completed,
          recorded_by: user?.id ?? null,
        },
        isAdmin,
      );
      await invalidate();
      showToast('Sabaq record save ho gaya');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Sabaq save nahi ho saka', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="سبق، سبقی اور منزل"
        subtitle="Daily Sabaq & Paras Progress Tracker"
        actions={
          <input
            type="date"
            aria-label="Sabaq ki tareekh"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
          />
        }
      />

      <div className="flex flex-wrap gap-gutter-xs" role="tablist">
        <button
          type="button"
          onClick={() => setSelectedClass('all')}
          className={`min-h-[40px] px-gutter-md rounded-full border font-label text-label-md ${
            selectedClass === 'all'
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface text-on-surface border-outline'
          }`}
        >
          {role === 'teacher' ? 'Meri Classes' : 'Sab Classes'}
        </button>
        {allowedClasses.map((cls) => (
          <button
            key={cls.id}
            type="button"
            onClick={() => setSelectedClass(cls.id)}
            className={`min-h-[40px] px-gutter-md rounded-full border font-label text-label-md ${
              selectedClass === cls.id
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline'
            }`}
          >
            {cls.name}
          </button>
        ))}
      </div>

      {role === 'teacher' && allowedClasses.length === 0 ? (
        <EmptyState
          title="Aap ko abhi koi class tafweez nahi ki gayi"
          subtitle="Mohtamim se rabta karein ke aap ki class muqarrar karein."
          icon="menu_book"
        />
      ) : students.length === 0 ? (
        <EmptyState title="Koi talib nahi mila" icon="menu_book" />
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
          {students.map((st) => {
            const d = drafts[st.id] || {
              sabaq: '',
              sabqi: '',
              manzil: '',
              paras_completed: st.paras_completed,
            };
            const pct = Math.round((d.paras_completed / 30) * 100);
            return (
              <article
                key={st.id}
                className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-label text-label-sm text-primary-ink tabular-nums">
                      {st.admission_no} • {classMap.get(st.class_id)}
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">{st.full_name}</h2>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="font-label text-label-md text-primary-ink">{d.paras_completed} / 30 Paras</span>
                    <div className="w-28 h-2 rounded-full bg-surface-variant overflow-hidden mt-1">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-label text-label-sm text-on-surface-variant">Aaj ka Sabaq</span>
                    <input
                      type="text"
                      value={d.sabaq}
                      onChange={(e) => updateDraft(st.id, { sabaq: e.target.value })}
                      placeholder="Para / Surah / Ayah"
                      className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-surface-variant">Sabqi</span>
                    <input
                      type="text"
                      value={d.sabqi}
                      onChange={(e) => updateDraft(st.id, { sabqi: e.target.value })}
                      placeholder="Sabqi hissa"
                      className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-surface-variant">Manzil</span>
                    <input
                      type="text"
                      value={d.manzil}
                      onChange={(e) => updateDraft(st.id, { manzil: e.target.value })}
                      placeholder="Manzil / Duhrani"
                      className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline">
                  <label className="flex items-center gap-2">
                    <span className="font-label text-label-sm text-on-surface-variant">Paras:</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      readOnly={!isAdmin}
                      value={d.paras_completed}
                      onChange={(e) => {
                        if (!isAdmin) return;
                        updateDraft(st.id, {
                          paras_completed: Math.min(30, Math.max(0, Number(e.target.value) || 0)),
                        });
                      }}
                      className={`w-20 min-h-[40px] px-2 rounded border border-outline font-body text-body-md tabular-nums ${
                        isAdmin ? 'bg-surface text-on-surface' : 'bg-surface-variant text-on-surface-variant'
                      }`}
                    />
                  </label>

                  <button
                    type="button"
                    disabled={savingId === st.id}
                    onClick={() => handleSaveStudent(st.id)}
                    className="min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md whitespace-nowrap"
                  >
                    {savingId === st.id ? 'Save...' : 'Save karein'}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
