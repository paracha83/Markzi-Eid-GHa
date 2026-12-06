import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatusChip } from '../components/ui/StatusChip';
import { calculateExamStats, calculateGrade } from '../utils/grade';
import { filterExamsForRole, getAllowedClassesForUser } from '../utils/roleScope';
import { formatReadableDate, getLocalDateString } from '../utils/date';
import type { ExamType } from '../types/database';

const DEFAULT_SUBJECTS = ['Hifz-ul-Quran', 'Tajweed', 'Islamiyat & Adaab', 'Nazra Quran', 'Fiqh & Arabic'];

export function ExamsResultsEntryPage() {
  const { data, isLoading } = useMadrasaData();
  const invalidate = useInvalidateMadrasa();
  const { user } = useAuth();
  const { role } = useRole();
  const { showToast } = useToast();

  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [totalMarks, setTotalMarks] = useState<number>(100);
  const [marksMap, setMarksMap] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [newExamOpen, setNewExamOpen] = useState(false);
  const [examName, setExamName] = useState('');
  const [examType, setExamType] = useState<ExamType>('monthly');
  const [examClassId, setExamClassId] = useState('');
  const [examDate, setExamDate] = useState(getLocalDateString());
  const [creatingExam, setCreatingExam] = useState(false);

  const [newSubjectOpen, setNewSubjectOpen] = useState(false);
  const [customSubject, setCustomSubject] = useState('');

  const allowedClasses = useMemo(() => {
    if (!data) return [];
    return getAllowedClassesForUser(user?.id, role, data.teachers, data.classes);
  }, [data, user?.id, role]);

  const allowedClassIds = useMemo(
    () => allowedClasses.map((c) => c.id),
    [allowedClasses],
  );

  const scopedExams = useMemo(() => {
    if (!data) return [];
    return filterExamsForRole(data.exams, role, allowedClassIds);
  }, [data, role, allowedClassIds]);

  useEffect(() => {
    if (!data) return;
    if (!selectedExamId && scopedExams.length > 0) {
      setSelectedExamId(scopedExams[0].id);
    }
    if (!examClassId && allowedClasses.length > 0) {
      setExamClassId(allowedClasses[0].id);
    }
  }, [data, scopedExams, allowedClasses, selectedExamId, examClassId]);

  const selectedExam = useMemo(
    () => scopedExams.find((e) => e.id === selectedExamId) ?? scopedExams[0],
    [scopedExams, selectedExamId],
  );

  const availableSubjects = useMemo(() => {
    if (!data || !selectedExam) return DEFAULT_SUBJECTS;
    const fromResults = Array.from(
      new Set(
        data.exam_results
          .filter((r) => r.exam_id === selectedExam.id)
          .map((r) => r.subject),
      ),
    );
    return fromResults.length > 0 ? fromResults : DEFAULT_SUBJECTS;
  }, [data, selectedExam]);

  useEffect(() => {
    if (availableSubjects.length > 0 && !availableSubjects.includes(selectedSubject)) {
      setSelectedSubject(availableSubjects[0]);
    }
  }, [availableSubjects, selectedSubject]);

  const classStudents = useMemo(() => {
    if (!data || !selectedExam) return [];
    return data.students
      .filter((s) => s.is_active && s.class_id === selectedExam.class_id)
      .sort((a, b) => a.admission_no.localeCompare(b.admission_no));
  }, [data, selectedExam]);

  useEffect(() => {
    if (!data || !selectedExam || !selectedSubject) return;
    const initial: Record<string, string> = {};
    let detectedTotal = 100;
    for (const s of classStudents) {
      const existing = data.exam_results.find(
        (r) =>
          r.exam_id === selectedExam.id &&
          r.student_id === s.id &&
          r.subject === selectedSubject,
      );
      if (existing) {
        initial[s.id] = String(existing.marks_obtained);
        detectedTotal = existing.total_marks || 100;
      } else {
        initial[s.id] = '';
      }
    }
    setTotalMarks(detectedTotal);
    setMarksMap(initial);
  }, [data, selectedExam, selectedSubject, classStudents]);

  const stats = useMemo(() => {
    const entries = classStudents
      .map((s) => {
        const raw = marksMap[s.id];
        if (raw === undefined || raw.trim() === '') return null;
        const val = Number(raw);
        if (Number.isNaN(val)) return null;
        return {
          student_id: s.id,
          marks_obtained: Math.min(totalMarks, Math.max(0, val)),
          total_marks: totalMarks,
        };
      })
      .filter((x): x is { student_id: string; marks_obtained: number; total_marks: number } => x !== null);
    return calculateExamStats(entries);
  }, [classStudents, marksMap, totalMarks]);

  const handleSaveResults = async () => {
    if (!selectedExam || !selectedSubject) return;
    const payload: Array<{
      exam_id: string;
      student_id: string;
      subject: string;
      marks_obtained: number;
      total_marks: number;
    }> = [];

    for (const s of classStudents) {
      const raw = (marksMap[s.id] ?? '').trim();
      if (raw === '') continue;
      const val = Number(raw);
      if (Number.isNaN(val) || val < 0 || val > totalMarks) {
        showToast(`${s.full_name} ke marks 0 se ${totalMarks} ke darmiyan likhein.`, 'error');
        return;
      }
      payload.push({
        exam_id: selectedExam.id,
        student_id: s.id,
        subject: selectedSubject,
        marks_obtained: val,
        total_marks: totalMarks,
      });
    }

    if (payload.length === 0) {
      showToast('Kam az kam ek talib ke marks darj karein.', 'warning');
      return;
    }

    setSaving(true);
    try {
      await madrasaApi.upsertExamResults(payload);
      await invalidate();
      showToast(`${selectedSubject} ke number mahfooz ho gaye.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Number save karne mein masla aaya.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim() || !examClassId) {
      showToast('Imtihan ka naam aur class zaroori hai.', 'error');
      return;
    }
    setCreatingExam(true);
    try {
      const created = await madrasaApi.createExam({
        name: examName.trim(),
        exam_type: examType,
        class_id: examClassId,
        exam_date: examDate,
      });
      await invalidate();
      setSelectedExamId(created.id);
      setExamName('');
      setNewExamOpen(false);
      showToast('Naya imtihan shamil ho gaya.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Imtihan banane mein masla aaya.', 'error');
    } finally {
      setCreatingExam(false);
    }
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customSubject.trim();
    if (!trimmed) return;
    setSelectedSubject(trimmed);
    setCustomSubject('');
    setNewSubjectOpen(false);
  };

  const gradeTone = (grade: string) => {
    if (grade === 'A+' || grade === 'A') return 'success' as const;
    if (grade === 'B' || grade === 'C') return 'accent' as const;
    if (grade === 'D') return 'warning' as const;
    return 'error' as const;
  };

  if (isLoading || !data) return <LoadingState message="Imtihanat ka record load ho raha hai..." />;

  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));
  const firstStudentForCard = classStudents[0];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="امتحان کے نمبر"
        subtitle="Exams & Results Entry"
        actions={
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {selectedExam && firstStudentForCard && (
              <Link
                to={`/exams/${selectedExam.id}/result/${firstStudentForCard.id}`}
                className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-surface text-primary-ink border border-primary-ink hover:bg-primary-container font-label text-label-md whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  workspace_premium
                </span>
                <span>Result Card Dekhein</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setNewExamOpen(true)}
              className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-accent text-on-accent hover:opacity-90 font-label text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>Naya Imtihan</span>
            </button>
          </div>
        }
      />

      {/* Selectors */}
      <section className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card grid grid-cols-1 md:grid-cols-4 gap-gutter-sm items-end">
        <label className="flex flex-col gap-1 md:col-span-2">
          <span className="font-label text-label-sm text-on-surface-variant">Imtihan chunein</span>
          <select
            aria-label="Imtihan"
            value={selectedExam?.id || ''}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
          >
            {scopedExams.length === 0 ? (
              <option value="">Abhi koi imtihan darj nahi</option>
            ) : (
              scopedExams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({classMap.get(ex.class_id) || ''} • {formatReadableDate(ex.exam_date)})
                </option>
              ))
            )}
          </select>
        </label>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-on-surface-variant">Mazmoon (Subject)</span>
            <button
              type="button"
              onClick={() => setNewSubjectOpen(true)}
              className="font-label text-label-sm text-primary-ink hover:underline"
            >
              + Naya Mazmoon
            </button>
          </div>
          <select
            aria-label="Subject"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
          >
            {[...new Set([...availableSubjects, selectedSubject].filter(Boolean))].map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">Kul Number</span>
          <input
            type="number"
            min={10}
            max={500}
            value={totalMarks}
            onChange={(e) => setTotalMarks(Math.max(1, Number(e.target.value) || 100))}
            className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
          />
        </label>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-3 gap-gutter-sm text-center tabular-nums">
        <article className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card">
          <span className="block font-label text-label-sm text-on-surface-variant">Class Avg</span>
          <p className="font-headline text-headline-sm md:text-headline-md text-primary-ink mt-1">
            {stats.classAveragePct}%
          </p>
        </article>
        <article className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card">
          <span className="block font-label text-label-sm text-on-surface-variant">Highest</span>
          <p className="font-headline text-headline-sm md:text-headline-md text-on-success-container mt-1">
            {stats.highestMarks}/{totalMarks}
          </p>
        </article>
        <article className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card">
          <span className="block font-label text-label-sm text-on-surface-variant">Pass %</span>
          <p className="font-headline text-headline-sm md:text-headline-md text-primary-ink mt-1">
            {stats.passPercentage}%
          </p>
        </article>
      </section>

      {/* Marks Entry Rows */}
      {role === 'teacher' && allowedClasses.length === 0 ? (
        <EmptyState
          title="Aap ko abhi koi class tafweez nahi ki gayi"
          subtitle="Mohtamim se rabta karein ke aap ki class muqarrar karein."
          icon="assignment"
        />
      ) : !selectedExam || classStudents.length === 0 ? (
        <EmptyState
          title={!selectedExam ? 'Abhi koi imtihan darj nahi' : 'Is class mein koi faal talib nahi'}
          subtitle="Naya imtihan banayein ya class chunein jismein talba maujood hon."
          icon="assignment"
        />
      ) : (
        <section className="bg-surface rounded-lg border border-outline divide-y divide-outline noor-shadow-card">
          {classStudents.map((student) => {
            const rawVal = marksMap[student.id] ?? '';
            const hasScore = rawVal.trim() !== '' && !Number.isNaN(Number(rawVal));
            const numericScore = hasScore ? Number(rawVal) : 0;
            const grade = hasScore ? calculateGrade(numericScore, totalMarks) : null;
            const isInvalid = hasScore && (numericScore < 0 || numericScore > totalMarks);

            return (
              <div
                key={student.id}
                className="p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm"
              >
                <div className="min-w-0 flex-1">
                  <h2 className="font-title text-title-md text-on-surface truncate">{student.full_name}</h2>
                  <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                    {student.admission_no} • Out of {totalMarks}
                  </p>
                </div>

                <div className="flex items-center gap-gutter-sm shrink-0">
                  <input
                    type="number"
                    min={0}
                    max={totalMarks}
                    value={rawVal}
                    aria-label={`Marks for ${student.full_name}`}
                    onChange={(e) =>
                      setMarksMap((prev) => ({
                        ...prev,
                        [student.id]: e.target.value,
                      }))
                    }
                    placeholder="—"
                    className={`w-20 min-h-[44px] px-2 text-center rounded bg-surface text-on-surface border font-body text-body-md tabular-nums focus:outline-none focus:ring-2 ${
                      isInvalid || grade === 'Fail'
                        ? 'border-error focus:ring-error/20'
                        : 'border-outline focus:border-primary-ink focus:ring-primary-ink/20'
                    }`}
                  />
                  <div className="w-16 flex justify-center">
                    {grade ? <StatusChip label={grade} tone={gradeTone(grade)} /> : <span className="text-body-sm text-on-surface-variant">—</span>}
                  </div>
                  <Link
                    to={`/exams/${selectedExam.id}/result/${student.id}`}
                    className="inline-flex items-center justify-center min-h-[44px] px-3 rounded-md bg-surface-variant text-primary-ink border border-outline hover:bg-primary-container font-label text-label-sm whitespace-nowrap"
                  >
                    Result Card
                  </Link>
                </div>
              </div>
            );
          })}

          <div className="p-gutter-md flex justify-end bg-surface-variant/30">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveResults}
              className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-xl rounded-md bg-primary text-on-primary hover:bg-primary-dark disabled:opacity-60 font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                save
              </span>
              <span>{saving ? 'Mahfooz ho raha hai...' : 'Results Save Karein'}</span>
            </button>
          </div>
        </section>
      )}

      {/* New Exam Modal */}
      <Modal
        open={newExamOpen}
        title="Naya Imtihan Shamil Karein"
        subtitle="Imtihan aur mutalliqa class muntakhab karein"
        onClose={() => setNewExamOpen(false)}
      >
        <form onSubmit={handleCreateExam} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Imtihan ka naam</span>
            <input
              type="text"
              required
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              placeholder="Masalan: Salana Imtihan 2026"
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Qisam</span>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value as ExamType)}
                className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              >
                <option value="monthly">Mahana (Monthly)</option>
                <option value="quarterly">Timahi (Quarterly)</option>
                <option value="annual">Salana (Annual)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Class</span>
              <select
                value={examClassId}
                onChange={(e) => setExamClassId(e.target.value)}
                className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              >
                {allowedClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Tareekh</span>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
            />
          </label>
          <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => setNewExamOpen(false)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Mansookh
            </button>
            <button
              type="submit"
              disabled={creatingExam}
              className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              {creatingExam ? 'Ban raha hai...' : 'Imtihan Banayein'}
            </button>
          </div>
        </form>
      </Modal>

      {/* New Subject Modal */}
      <Modal
        open={newSubjectOpen}
        title="Naya Mazmoon"
        subtitle="Imtihan ke liye naya mazmoon shamil karein"
        onClose={() => setNewSubjectOpen(false)}
      >
        <form onSubmit={handleAddSubject} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Mazmoon ka naam</span>
            <input
              type="text"
              required
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              placeholder="Masalan: Hifz-ul-Quran"
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setNewSubjectOpen(false)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Band karein
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              Shamil karein
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
