import { Link, useParams } from 'react-router-dom';
import { useMadrasaData } from '../hooks/useMadrasaData';
import { LogoMark } from '../components/ui/LogoMark';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusChip } from '../components/ui/StatusChip';
import { calculateGrade, calculateStudentRank, getGradeRemark } from '../utils/grade';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { formatReadableDate } from '../utils/date';

export function ResultCardPage() {
  const { examId, studentId } = useParams();
  const { data, isLoading } = useMadrasaData();

  if (isLoading || !data) return <LoadingState message="Natija card tayyar ho raha hai..." />;

  const exam = data.exams.find((e) => e.id === examId);
  const student = data.students.find((s) => s.id === studentId);

  if (!exam || !student) {
    return (
      <EmptyState
        title="Natija card nahi mila"
        subtitle="Is imtihan ya talib ka record maujood nahi hai."
        icon="workspace_premium"
        action={
          <Link
            to="/exams"
            className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary inline-flex items-center font-label text-label-md"
          >
            Imtihanat par wapas jayein
          </Link>
        }
      />
    );
  }

  const className = data.classes.find((c) => c.id === student.class_id)?.name || '';
  const studentResults = data.exam_results.filter(
    (r) => r.exam_id === exam.id && r.student_id === student.id,
  );

  const totalObtained = studentResults.reduce((acc, r) => acc + r.marks_obtained, 0);
  const totalMax = studentResults.reduce((acc, r) => acc + r.total_marks, 0);
  const pct = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;
  const remark = getGradeRemark(pct);

  // Compute rank among all students who have marks in this exam
  const totalsByStudent = new Map<string, number>();
  for (const r of data.exam_results.filter((er) => er.exam_id === exam.id)) {
    totalsByStudent.set(r.student_id, (totalsByStudent.get(r.student_id) || 0) + r.marks_obtained);
  }
  const rankList = Array.from(totalsByStudent.entries()).map(([sid, obtained]) => ({
    student_id: sid,
    obtained,
  }));
  const { ordinal } = calculateStudentRank(rankList, student.id);

  const gradeTone = (g: string) => {
    if (g === 'A+' || g === 'A') return 'success' as const;
    if (g === 'B' || g === 'C') return 'accent' as const;
    if (g === 'D') return 'warning' as const;
    return 'error' as const;
  };

  const waText = `Assalamu alaikum ${student.father_name} sahab. ${student.full_name} (${student.admission_no}, ${className}) ka ${exam.name} ka natija: Total ${totalObtained}/${totalMax} (${pct}%), Position: ${ordinal}, Darja: ${remark}. - ${data.madrasa_settings.madrasa_name}`;
  const waUrl = buildWhatsAppUrl(student.phone, waText, data.madrasa_settings.country_code);

  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-gutter-lg">
      {/* Official Double-Gold Bordered Natija Card */}
      <article className="print-only-card bg-surface rounded-lg p-gutter-lg md:p-gutter-xl border-4 border-double border-accent noor-shadow-card relative overflow-hidden">
        <div className="noor-star-lattice opacity-[0.06] pointer-events-none absolute inset-0" aria-hidden="true" />

        <div className="relative z-10 flex flex-col gap-gutter-md">
          {/* Header */}
          <header className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline">
            <div className="flex items-center gap-gutter-sm">
              <LogoMark variant="full" customSrc={data.madrasa_settings.logo_url} sizeClass="w-12 h-12" />
              <div>
                <h1 dir="rtl" lang="ur" className="font-urdu text-urdu-md text-primary-ink text-left">
                  نتیجہ کارڈ
                </h1>
                <p className="font-label text-label-md text-on-surface-variant">
                  {data.madrasa_settings.madrasa_name}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="block font-title text-title-md text-primary-ink">{exam.name}</span>
              <span className="block font-body text-body-sm text-on-surface-variant tabular-nums">
                {formatReadableDate(exam.exam_date)}
              </span>
            </div>
          </header>

          {/* Student Info */}
          <div className="rounded-md bg-primary-container/50 border border-outline p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">{student.full_name}</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Walid: {student.father_name}
              </p>
            </div>
            <div className="text-right tabular-nums">
              <span className="block font-label text-label-md text-primary-ink">
                {student.admission_no} • {className}
              </span>
              <span className="block font-body text-body-sm text-on-surface-variant">
                Paras Mukammal: {student.paras_completed}/30
              </span>
            </div>
          </div>

          {/* Subject Marks */}
          {studentResults.length === 0 ? (
            <div className="rounded-md bg-surface-variant/40 border border-outline p-gutter-md text-center">
              <p className="font-body text-body-md text-on-surface-variant">
                Is imtihan ke number abhi darj nahi kiye gaye.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline font-label text-label-sm text-on-surface-variant">
                    <th className="py-2 pr-3">Mazmoon</th>
                    <th className="py-2 px-3 text-center">Number</th>
                    <th className="py-2 pl-3 text-right">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline tabular-nums">
                  {studentResults.map((row) => {
                    const g = calculateGrade(row.marks_obtained, row.total_marks);
                    return (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-3 font-title text-title-md text-on-surface">{row.subject}</td>
                        <td className="py-2.5 px-3 text-center font-body text-body-md text-on-surface">
                          {row.marks_obtained} / {row.total_marks}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <StatusChip label={g} tone={gradeTone(g)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Summary Row */}
          {studentResults.length > 0 && (
            <div className="grid grid-cols-3 gap-gutter-xs rounded-md bg-accent-container/60 border border-accent/40 p-gutter-md text-center tabular-nums">
              <div>
                <span className="block font-label text-label-sm text-on-accent-container">Total</span>
                <p className="font-headline text-headline-sm text-primary-ink mt-0.5">
                  {totalObtained}/{totalMax}
                </p>
              </div>
              <div>
                <span className="block font-label text-label-sm text-on-accent-container">Position</span>
                <p className="font-headline text-headline-sm text-on-accent-container mt-0.5">
                  {ordinal} ({pct}%)
                </p>
              </div>
              <div>
                <span className="block font-label text-label-sm text-on-accent-container">Remark</span>
                <p className="font-headline text-headline-sm text-primary-ink mt-0.5">{remark}</p>
              </div>
            </div>
          )}

          {/* Signatures */}
          <footer className="pt-gutter-lg mt-gutter-xs border-t border-outline flex items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <div className="w-28 border-b border-on-surface-variant/50 h-6" />
              <span className="font-label text-label-sm text-on-surface-variant">Dastkhat Ustad</span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <div className="w-28 border-b border-on-surface-variant/50 h-6" />
              <span className="font-label text-label-sm text-on-surface-variant">Dastkhat Mohtamim</span>
            </div>
          </footer>
        </div>
      </article>

      {/* Action Buttons */}
      <div className="no-print flex flex-col gap-gutter-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-md rounded-md bg-surface text-primary-ink border border-primary-ink hover:bg-primary-container font-label text-label-lg"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              print
            </span>
            <span>Print</span>
          </button>

          {student.whatsapp_enabled && studentResults.length > 0 && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-md rounded-md bg-whatsapp text-on-whatsapp hover:opacity-90 font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                chat
              </span>
              <span>WhatsApp par bhejein</span>
            </a>
          )}
        </div>

        <Link
          to="/exams"
          className="w-full inline-flex items-center justify-center min-h-[48px] rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg"
        >
          Wapas Imtihanat par jayein
        </Link>
      </div>
    </div>
  );
}
