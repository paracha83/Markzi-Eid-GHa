import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMadrasaData } from '../hooks/useMadrasaData';
import { useRole } from '../hooks/useRole';
import { resolveStudentPhotoSignedUrl } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusChip } from '../components/ui/StatusChip';
import { ContactButtons } from '../components/ui/ContactButtons';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { calculatePayableFee, formatRs } from '../utils/finance';
import { calculateGrade } from '../utils/grade';
import { formatMonthLabel, formatReadableDate } from '../utils/date';

type ProfileTab = 'maloomat' | 'hazri' | 'sabaq' | 'fees' | 'nataij';

export function StudentProfilePage() {
  const { id } = useParams();
  const { data, isLoading } = useMadrasaData();
  const { canAddEditStudents, canFeesAndAccounts, canExams } = useRole();
  const [activeTab, setActiveTab] = useState<ProfileTab>('maloomat');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const student = data?.students.find((s) => s.id === id);

  useEffect(() => {
    let active = true;
    if (!student?.photo_url) {
      setPhotoUrl(null);
      return;
    }
    resolveStudentPhotoSignedUrl(student.photo_url).then((url) => {
      if (active) setPhotoUrl(url);
    });
    return () => {
      active = false;
    };
  }, [student?.photo_url]);

  if (isLoading || !data) return <LoadingState message="Talib ka profile load ho raha hai..." />;

  if (!student) {
    return (
      <EmptyState
        title="Talib nahi mila"
        icon="person_off"
        action={
          <Link to="/students" className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary inline-flex items-center font-label text-label-md">
            Talba par wapas jayein
          </Link>
        }
      />
    );
  }

  const className = data.classes.find((c) => c.id === student.class_id)?.name || '';
  const payable = calculatePayableFee(student.monthly_fee, student.discount);

  const studentAttendance = data.attendance
    .filter((a) => a.student_id === student.id)
    .sort((a, b) => b.attendance_date.localeCompare(a.attendance_date));
  const studentSabaq = data.sabaq_records
    .filter((r) => r.student_id === student.id)
    .sort((a, b) => b.record_date.localeCompare(a.record_date));
  const studentFees = data.fee_payments
    .filter((p) => p.student_id === student.id)
    .sort((a, b) => b.fee_month.localeCompare(a.fee_month));
  const studentResults = data.exam_results.filter((r) => r.student_id === student.id);

  // Group exam results by exam
  const examMap = new Map(data.exams.map((ex) => [ex.id, ex]));
  const groupedExamIds = Array.from(new Set(studentResults.map((r) => r.exam_id)));

  const tabs: Array<{ id: ProfileTab; label: string }> = [
    { id: 'maloomat', label: 'Maloomat' },
    { id: 'hazri', label: 'Hazri' },
    { id: 'sabaq', label: 'Sabaq' },
    ...(canFeesAndAccounts ? [{ id: 'fees' as const, label: 'Fees' }] : []),
    { id: 'nataij', label: 'Nataij' },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="طالب علم پروفائل"
        subtitle={`${student.full_name} • ${student.admission_no}`}
        backTo="/students"
        actions={
          canAddEditStudents ? (
            <Link
              to={`/students/${student.id}/edit`}
              className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md bg-surface text-primary-ink border border-primary-ink hover:bg-primary-container font-label text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                edit
              </span>
              <span>Edit karein</span>
            </Link>
          ) : undefined
        }
      />

      {/* Profile Hero Summary (Geometric emblem, no human faces) */}
      <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-16 h-16 rounded-full bg-primary-container border border-accent/50 flex items-center justify-center overflow-hidden text-primary-ink shrink-0">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={student.full_name}
                className="w-full h-full object-cover"
                onError={() => setPhotoUrl(null)}
              />
            ) : (
              <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                school
              </span>
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline text-headline-md text-on-surface">{student.full_name}</h2>
              <StatusChip label={student.admission_no} tone="primary" />
              <StatusChip label={className} tone="accent" />
            </div>
            <p className="font-body text-body-md text-on-surface-variant mt-0.5">
              Walid: {student.father_name} • {student.phone}
            </p>
          </div>
        </div>

        <ContactButtons
          phone={student.phone}
          studentName={student.full_name}
          whatsappEnabled={student.whatsapp_enabled}
          whatsappMessage={`Assalamu alaikum ${student.father_name} sahab, ${data.madrasa_settings.madrasa_name} se ${student.full_name} ke mutalliq rabta kar rahe hain.`}
          countryCode={data.madrasa_settings.country_code}
        />
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-gutter-xs border-b border-outline pb-gutter-xs" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[44px] px-gutter-md rounded-md font-label text-label-md transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-primary text-on-primary'
                : 'bg-surface text-on-surface border border-outline hover:bg-surface-variant'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'maloomat' && (
        <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-on-surface-variant">Admission Number</span>
            <p className="font-title text-title-md text-on-surface tabular-nums">{student.admission_no}</p>
          </div>
          <div>
            <span className="font-label text-label-sm text-on-surface-variant">Tareekh-e-Paidaish</span>
            <p className="font-title text-title-md text-on-surface tabular-nums">
              {student.date_of_birth ? formatReadableDate(student.date_of_birth) : 'Darj nahi'}
            </p>
          </div>
          <div>
            <span className="font-label text-label-sm text-on-surface-variant">Pata</span>
            <p className="font-title text-title-md text-on-surface">{student.address || 'Darj nahi'}</p>
          </div>
          <div>
            <span className="font-label text-label-sm text-on-surface-variant">Mukammal Paras</span>
            <p className="font-title text-title-md text-primary-ink tabular-nums">{student.paras_completed} / 30</p>
          </div>
          <div>
            <span className="font-label text-label-sm text-on-surface-variant">Mahana Fees / Riaayat</span>
            <p className="font-title text-title-md text-on-surface tabular-nums">
              {formatRs(student.monthly_fee)} − {formatRs(student.discount)}
            </p>
          </div>
          <div>
            <span className="font-label text-label-sm text-on-surface-variant">Qabil-e-Ada Fees</span>
            <p className="font-headline text-headline-sm text-primary-ink tabular-nums">{formatRs(payable)}</p>
          </div>
        </section>
      )}

      {activeTab === 'hazri' && (
        <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md">
          <div className="flex flex-wrap gap-gutter-sm">
            <StatusChip
              label={`Hazir: ${studentAttendance.filter((a) => a.status === 'present').length}`}
              tone="success"
            />
            <StatusChip
              label={`Ghair Hazir: ${studentAttendance.filter((a) => a.status === 'absent').length}`}
              tone="error"
            />
            <StatusChip
              label={`Chutti: ${studentAttendance.filter((a) => a.status === 'leave').length}`}
              tone="warning"
            />
          </div>
          {studentAttendance.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">Abhi hazri record maujood nahi.</p>
          ) : (
            <div className="divide-y divide-outline">
              {studentAttendance.map((att) => (
                <div key={att.id} className="py-2.5 flex items-center justify-between">
                  <span className="font-body text-body-md text-on-surface tabular-nums">
                    {formatReadableDate(att.attendance_date)}
                  </span>
                  <StatusChip
                    label={att.status === 'present' ? 'Hazir' : att.status === 'absent' ? 'Ghair Hazir' : 'Chutti'}
                    tone={att.status === 'present' ? 'success' : att.status === 'absent' ? 'error' : 'warning'}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'sabaq' && (
        <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-sm">
          {studentSabaq.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">Abhi sabaq record darj nahi hua.</p>
          ) : (
            <div className="divide-y divide-outline">
              {studentSabaq.map((sq) => (
                <div key={sq.id} className="py-3 flex flex-col gap-1">
                  <span className="font-label text-label-sm text-primary-ink tabular-nums">
                    {formatReadableDate(sq.record_date)}
                  </span>
                  <p className="font-body text-body-md text-on-surface">
                    <strong>Sabaq:</strong> {sq.sabaq || '—'}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    <strong>Sabqi:</strong> {sq.sabqi || '—'} • <strong>Manzil:</strong> {sq.manzil || '—'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'fees' && (
        <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-sm">
          {studentFees.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">Abhi koi fee rasid maujood nahi.</p>
          ) : (
            <div className="divide-y divide-outline">
              {studentFees.map((fp) => (
                <div key={fp.id} className="py-3 flex items-center justify-between gap-gutter-sm">
                  <div>
                    <p className="font-title text-title-md text-on-surface">
                      {formatMonthLabel(fp.fee_month)}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      {fp.receipt_no} • {fp.payment_method.toUpperCase()} • {formatRs(fp.amount)}
                    </p>
                  </div>
                  {canFeesAndAccounts && (
                    <Link
                      to={`/fees/receipt/${fp.id}`}
                      className="inline-flex items-center min-h-[40px] px-gutter-md rounded-md border border-primary-ink text-primary-ink hover:bg-primary-container font-label text-label-md"
                    >
                      Rasid
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'nataij' && (
        <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md">
          {groupedExamIds.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">Abhi kisi imtihan ka natija darj nahi.</p>
          ) : (
            groupedExamIds.map((exId) => {
              const ex = examMap.get(exId);
              const rows = studentResults.filter((r) => r.exam_id === exId);
              return (
                <div key={exId} className="border border-outline rounded-md p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-title text-title-md text-primary-ink">{ex?.name || 'Imtihan'}</h3>
                      <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {ex ? formatReadableDate(ex.exam_date) : ''}
                      </p>
                    </div>
                    {canExams && (
                      <Link
                        to={`/exams/${exId}/result/${student.id}`}
                        className="inline-flex items-center min-h-[40px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-md"
                      >
                        Result Card
                      </Link>
                    )}
                  </div>
                  <div className="divide-y divide-outline">
                    {rows.map((r) => (
                      <div key={r.id} className="py-2 flex items-center justify-between tabular-nums">
                        <span className="font-body text-body-md">{r.subject}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-label text-label-md">
                            {r.marks_obtained} / {r.total_marks}
                          </span>
                          <StatusChip label={calculateGrade(r.marks_obtained, r.total_marks)} tone="success" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}
    </div>
  );
}
