import { useEffect, useMemo, useState } from 'react';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useRole } from '../hooks/useRole';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

const WEEKDAYS = [
  { value: 0, short: 'Sat', label: 'Hafta (Saturday)' },
  { value: 1, short: 'Sun', label: 'Itwar (Sunday)' },
  { value: 2, short: 'Mon', label: 'Peer (Monday)' },
  { value: 3, short: 'Tue', label: 'Mangal (Tuesday)' },
  { value: 4, short: 'Wed', label: 'Budh (Wednesday)' },
  { value: 5, short: 'Thu', label: 'Jumeraat (Thursday)' },
];

const CARD_THEMES = [
  'bg-primary-container border-primary/25 text-on-primary-container',
  'bg-accent-container border-accent/40 text-on-accent-container',
  'bg-surface border-outline text-on-surface',
  'bg-surface-variant border-outline text-on-surface',
];

export function TimeTablePage() {
  const { data, isLoading } = useMadrasaData();
  const { canManageTimetable } = useRole();
  const invalidate = useInvalidateMadrasa();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'class' | 'teacher'>('class');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [selectedDay, setSelectedDay] = useState<number>(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [formClassId, setFormClassId] = useState('');
  const [formTeacherId, setFormTeacherId] = useState('');
  const [formDay, setFormDay] = useState<number>(0);
  const [formPeriod, setFormPeriod] = useState('Period 1');
  const [formStart, setFormStart] = useState('08:00');
  const [formEnd, setFormEnd] = useState('09:15');
  const [formSubject, setFormSubject] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    if (!selectedClassId && data.classes.length > 0) {
      setSelectedClassId(data.classes[0].id);
      setFormClassId(data.classes[0].id);
    }
    if (!selectedTeacherId && data.teachers.length > 0) {
      setSelectedTeacherId(data.teachers[0].id);
      setFormTeacherId(data.teachers[0].id);
    }
  }, [data, selectedClassId, selectedTeacherId]);

  const filteredEntries = useMemo(() => {
    if (!data) return [];
    return data.timetable_entries
      .filter((entry) => {
        if (entry.day_of_week !== selectedDay) return false;
        if (mode === 'class') {
          return selectedClassId ? entry.class_id === selectedClassId : true;
        }
        return selectedTeacherId ? entry.teacher_id === selectedTeacherId : true;
      })
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [data, mode, selectedClassId, selectedTeacherId, selectedDay]);

  const handleAddPeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formClassId || !formSubject.trim()) {
      showToast('Class aur mazmoon darj karein.', 'error');
      return;
    }
    setSaving(true);
    try {
      await madrasaApi.createTimetableEntry({
        class_id: formClassId,
        teacher_id: formTeacherId,
        day_of_week: formDay,
        period_label: formPeriod.trim() || 'Period 1',
        start_time: formStart,
        end_time: formEnd,
        subject: formSubject.trim(),
      });
      await invalidate();
      setSelectedDay(formDay);
      setFormSubject('');
      setModalOpen(false);
      showToast('Naya period time table mein shamil ho gaya.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Period save karne mein masla aaya.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await madrasaApi.deleteTimetableEntry(id);
      await invalidate();
      showToast('Period hazaf kar diya gaya.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Period delete karne mein masla aaya.', 'error');
    }
  };

  if (isLoading || !data) return <LoadingState message="Time table load ho raha hai..." />;

  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));
  const teacherMap = new Map(data.teachers.map((t) => [t.id, t.full_name]));

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="ٹائم ٹیبل"
        subtitle="Weekly Time Table (Hafta ta Jumeraat)"
        actions={
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="inline-flex rounded-md bg-surface-variant border border-outline p-1">
              <button
                type="button"
                onClick={() => setMode('class')}
                className={`min-h-[38px] px-3 rounded-sm font-label text-label-sm transition-colors ${
                  mode === 'class' ? 'bg-primary text-on-primary' : 'text-on-surface'
                }`}
              >
                Class wise
              </button>
              <button
                type="button"
                onClick={() => setMode('teacher')}
                className={`min-h-[38px] px-3 rounded-sm font-label text-label-sm transition-colors ${
                  mode === 'teacher' ? 'bg-primary text-on-primary' : 'text-on-surface'
                }`}
              >
                Ustad wise
              </button>
            </div>
            {canManageTimetable && (
              <button
                type="button"
                onClick={() => {
                  setFormDay(selectedDay);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-accent text-on-accent hover:opacity-90 font-label text-label-md whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add
                </span>
                <span>Naya Period</span>
              </button>
            )}
          </div>
        }
      />

      {/* Filter & Weekday Tabs */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card">
          <div className="w-full sm:w-64">
            {mode === 'class' ? (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">Class chunein</span>
                <select
                  aria-label="Filter by class"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
                >
                  {data.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-variant">Ustad chunein</span>
                <select
                  aria-label="Filter by teacher"
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
                >
                  {data.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="grid grid-cols-6 gap-gutter-xs w-full sm:w-auto flex-1 max-w-lg">
            {WEEKDAYS.map((day) => (
              <button
                key={day.value}
                type="button"
                onClick={() => setSelectedDay(day.value)}
                className={`min-h-[44px] px-2 rounded-md border font-label text-label-sm transition-colors ${
                  selectedDay === day.value
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-on-surface border-outline hover:bg-surface-variant'
                }`}
              >
                {day.short}
              </button>
            ))}
          </div>
        </div>

        {/* Periods List */}
        {filteredEntries.length === 0 ? (
          <EmptyState
            title={`${WEEKDAYS[selectedDay]?.label || 'Is din'} koi period darj nahi`}
            subtitle={
              canManageTimetable
                ? "Naya period shamil karne ke liye 'Naya Period' button dabayein."
                : 'Abhi is din ke liye koi period muqarrar nahi hai.'
            }
            icon="calendar_month"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {filteredEntries.map((entry, idx) => {
              const cardTheme = CARD_THEMES[idx % CARD_THEMES.length];
              return (
                <article
                  key={entry.id}
                  className={`rounded-lg border p-gutter-md noor-shadow-card flex items-center justify-between gap-gutter-sm ${cardTheme}`}
                >
                  <div className="min-w-0">
                    <span className="block font-label text-label-sm opacity-85 tabular-nums">
                      {entry.period_label} • {entry.start_time} - {entry.end_time}
                    </span>
                    <h2 className="font-headline text-headline-sm mt-0.5 truncate">{entry.subject}</h2>
                    <p className="font-body text-body-sm opacity-90 mt-0.5">
                      {mode === 'class'
                        ? (entry.teacher_id ? teacherMap.get(entry.teacher_id) : null) || 'Ustad muqarrar nahi'
                        : classMap.get(entry.class_id) || ''}
                    </p>
                  </div>
                  {canManageTimetable && (
                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      aria-label={`${entry.subject} period delete karein`}
                      className="inline-flex items-center justify-center w-11 h-11 rounded-md border border-current/20 hover:bg-error-container hover:text-error transition-colors shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Period Modal */}
      <Modal
        open={canManageTimetable && modalOpen}
        title="Naya Period Shamil Karein"
        subtitle="Class, ustad aur waqt muntakhab karein"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleAddPeriod} className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Class</span>
              <select
                value={formClassId}
                onChange={(e) => setFormClassId(e.target.value)}
                className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              >
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Ustad</span>
              <select
                value={formTeacherId}
                onChange={(e) => setFormTeacherId(e.target.value)}
                className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              >
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Din (Day)</span>
              <select
                value={formDay}
                onChange={(e) => setFormDay(Number(e.target.value))}
                className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              >
                {WEEKDAYS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Period Label</span>
              <input
                type="text"
                value={formPeriod}
                onChange={(e) => setFormPeriod(e.target.value)}
                placeholder="Period 1"
                className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Shuru Waqt</span>
              <input
                type="time"
                value={formStart}
                onChange={(e) => setFormStart(e.target.value)}
                className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Ikhtitam Waqt</span>
              <input
                type="time"
                value={formEnd}
                onChange={(e) => setFormEnd(e.target.value)}
                className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Mazmoon / Sabaq</span>
            <input
              type="text"
              required
              value={formSubject}
              onChange={(e) => setFormSubject(e.target.value)}
              placeholder="Masalan: Tajweed & Makharij"
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>

          <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Mansookh
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              {saving ? 'Save ho raha hai...' : 'Save Karein'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
