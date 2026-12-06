import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { ContactButtons } from '../components/ui/ContactButtons';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { StatusChip } from '../components/ui/StatusChip';
import { interpolateMessageTemplate } from '../utils/whatsapp';
import { filterStudentsForRole, getAllowedClassesForUser } from '../utils/roleScope';
import { formatReadableDate, getLocalDateString } from '../utils/date';
import type { AttendanceStatus, ContactMethod } from '../types/database';

export function DailyAttendancePage() {
  const { data, isLoading } = useMadrasaData();
  const invalidate = useInvalidateMadrasa();
  const { user } = useAuth();
  const { role } = useRole();
  const { showToast } = useToast();

  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString());
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);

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

  const visibleStudents = useMemo(() => {
    return scopedStudents
      .filter((s) => s.is_active)
      .filter((s) => (selectedClass === 'all' ? true : s.class_id === selectedClass));
  }, [scopedStudents, selectedClass]);

  useEffect(() => {
    if (!data) return;
    const next: Record<string, AttendanceStatus> = {};
    for (const s of scopedStudents.filter((st) => st.is_active)) {
      const rec = data.attendance.find(
        (a) => a.student_id === s.id && a.attendance_date === selectedDate,
      );
      if (rec) {
        next[s.id] = rec.status;
      }
    }
    setDraftStatuses(next);
  }, [data, scopedStudents, selectedDate]);

  if (isLoading || !data) return <LoadingState message="Hazri list load ho rahi hai..." />;

  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));

  const presentCount = visibleStudents.filter((s) => draftStatuses[s.id] === 'present').length;
  const absentCount = visibleStudents.filter((s) => draftStatuses[s.id] === 'absent').length;
  const leaveCount = visibleStudents.filter((s) => draftStatuses[s.id] === 'leave').length;

  const markAllPresent = () => {
    setDraftStatuses((prev) => {
      const copy = { ...prev };
      for (const s of visibleStudents) {
        copy[s.id] = 'present';
      }
      return copy;
    });
  };

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setDraftStatuses((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSave = async () => {
    const records = visibleStudents
      .filter((s) => Boolean(draftStatuses[s.id]))
      .map((s) => ({
        student_id: s.id,
        attendance_date: selectedDate,
        status: draftStatuses[s.id],
      }));

    if (records.length === 0) {
      showToast('Kam az kam aik talib ki hazri lagayein', 'warning');
      return;
    }

    setSaving(true);
    try {
      await madrasaApi.upsertAttendance(records, user?.id ?? null);
      await invalidate();
      showToast('Hazri save ho gayi');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Hazri save nahi ho saki', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleContact = async (studentId: string, method: ContactMethod) => {
    try {
      await madrasaApi.logAbsenceContact(studentId, selectedDate, method, user?.id ?? null);
      await invalidate();
      showToast('Rabta record ho gaya');
    } catch {
      // Non-blocking
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="روزانہ حاضری"
        subtitle="Daily Attendance"
        actions={
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={markAllPresent}
              className="min-h-[44px] px-gutter-md rounded-md bg-primary-container text-primary-ink border border-primary-ink/25 hover:bg-primary hover:text-on-primary transition-colors font-label text-label-md whitespace-nowrap"
            >
              Sab ko hazir karein
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary hover:bg-primary-dark disabled:opacity-60 transition-colors font-label text-label-md whitespace-nowrap"
            >
              {saving ? 'Save ho raha hai...' : 'Hazri save karein'}
            </button>
          </div>
        }
      />

      {/* Controls & Summary */}
      <section className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card flex flex-col gap-gutter-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <label className="flex items-center gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface whitespace-nowrap">Tareekh:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
            />
          </label>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            <StatusChip label={`Hazir: ${presentCount}`} tone="success" />
            <Link to="/absent-follow-up">
              <StatusChip label={`Ghair hazir: ${absentCount}`} tone="error" />
            </Link>
            <StatusChip label={`Chutti: ${leaveCount}`} tone="warning" />
          </div>
        </div>

        <div className="flex flex-wrap gap-gutter-xs" role="tablist" aria-label="Class filter">
          <button
            type="button"
            role="tab"
            aria-selected={selectedClass === 'all'}
            onClick={() => setSelectedClass('all')}
            className={`min-h-[40px] px-gutter-md rounded-full font-label text-label-md border whitespace-nowrap ${
              selectedClass === 'all'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-variant text-on-surface border-outline'
            }`}
          >
            {role === 'teacher' ? 'Meri Classes' : 'Sab Classes'}
          </button>
          {allowedClasses.map((cls) => (
            <button
              key={cls.id}
              type="button"
              role="tab"
              aria-selected={selectedClass === cls.id}
              onClick={() => setSelectedClass(cls.id)}
              className={`min-h-[40px] px-gutter-md rounded-full font-label text-label-md border whitespace-nowrap ${
                selectedClass === cls.id
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-variant text-on-surface border-outline'
              }`}
            >
              {cls.name}
            </button>
          ))}
        </div>
      </section>

      {allowedClasses.length === 0 && role === 'teacher' ? (
        <EmptyState
          title="Aap ko abhi koi class tafweez nahi ki gayi"
          subtitle="Mohtamim se rabta karein ke aap ki class muqarrar karein."
          icon="fact_check"
        />
      ) : visibleStudents.length === 0 ? (
        <EmptyState title="Is class mein koi talib nahi" icon="fact_check" />
      ) : (
        <section className="flex flex-col gap-gutter-sm">
          {visibleStudents.map((st) => {
            const stStatus = draftStatuses[st.id];
            const clsName = classMap.get(st.class_id) || '';
            const waMsg = interpolateMessageTemplate(data.madrasa_settings.wa_absent_template, {
              father: st.father_name,
              student: st.full_name,
              class: clsName,
              date: formatReadableDate(selectedDate),
              madrasa: data.madrasa_settings.madrasa_name,
            });
            return (
              <article
                key={st.id}
                className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card flex flex-col gap-gutter-sm"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-label text-label-sm text-primary-ink tabular-nums">{st.admission_no}</span>
                      <span className="font-label text-label-sm text-on-surface-variant">• {clsName}</span>
                    </div>
                    <h2 className="font-title text-title-md text-on-surface">{st.full_name}</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">Walid: {st.father_name}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-gutter-xs sm:w-auto w-full" role="group" aria-label={`Hazri ${st.full_name}`}>
                    <button
                      type="button"
                      aria-pressed={stStatus === 'present'}
                      onClick={() => setStudentStatus(st.id, 'present')}
                      className={`min-h-[44px] px-gutter-md rounded-md font-label text-label-md border transition-colors whitespace-nowrap ${
                        stStatus === 'present'
                          ? 'bg-success text-on-success border-success'
                          : 'bg-surface-variant text-on-surface border-outline hover:border-success'
                      }`}
                    >
                      Hazir
                    </button>
                    <button
                      type="button"
                      aria-pressed={stStatus === 'absent'}
                      onClick={() => setStudentStatus(st.id, 'absent')}
                      className={`min-h-[44px] px-gutter-md rounded-md font-label text-label-md border transition-colors whitespace-nowrap ${
                        stStatus === 'absent'
                          ? 'bg-error text-on-error border-error'
                          : 'bg-surface-variant text-on-surface border-outline hover:border-error'
                      }`}
                    >
                      Ghair hazir
                    </button>
                    <button
                      type="button"
                      aria-pressed={stStatus === 'leave'}
                      onClick={() => setStudentStatus(st.id, 'leave')}
                      className={`min-h-[44px] px-gutter-md rounded-md font-label text-label-md border transition-colors whitespace-nowrap ${
                        stStatus === 'leave'
                          ? 'bg-warning text-on-warning border-warning'
                          : 'bg-surface-variant text-on-surface border-outline hover:border-warning'
                      }`}
                    >
                      Chutti
                    </button>
                  </div>
                </div>

                {stStatus === 'absent' && (
                  <div className="pt-gutter-sm border-t border-outline flex flex-wrap items-center justify-between gap-gutter-sm bg-error-container/40 -mx-gutter-md -mb-gutter-md px-gutter-md py-gutter-sm rounded-b-lg">
                    <span className="font-label text-label-sm text-on-error-container">
                      Walidain ko fori ittila dein:
                    </span>
                    <ContactButtons
                      compact
                      phone={st.phone}
                      studentName={st.full_name}
                      whatsappEnabled={st.whatsapp_enabled}
                      whatsappMessage={waMsg}
                      countryCode={data.madrasa_settings.country_code}
                      onContact={(method) => handleContact(st.id, method)}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
