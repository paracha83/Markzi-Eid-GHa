import React, { useState } from 'react';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { formatRs } from '../utils/finance';
import { buildTelUrl } from '../utils/whatsapp';
import { formatReadableDate, getLocalDateString } from '../utils/date';
import type { AttendanceStatus } from '../types/database';

export function TeachersPage() {
  const { data, isLoading } = useMadrasaData();
  const invalidate = useInvalidateMadrasa();
  const { showToast } = useToast();

  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [salary, setSalary] = useState('30000');
  const [saving, setSaving] = useState(false);

  const today = getLocalDateString();

  if (isLoading || !data) return <LoadingState message="Asatiza ki fehrist load ho rahi hai..." />;

  const totalPayroll = data.teachers
    .filter((t) => t.is_active)
    .reduce((acc, t) => acc + (Number(t.monthly_salary) || 0), 0);

  const getTeacherStatus = (teacherId: string): AttendanceStatus | undefined =>
    data.teacher_attendance.find((a) => a.teacher_id === teacherId && a.attendance_date === today)?.status;

  const handleMarkTeacherAttendance = async (teacherId: string, status: AttendanceStatus) => {
    try {
      await madrasaApi.upsertTeacherAttendance(teacherId, today, status);
      await invalidate();
      showToast('Ustad ki hazri update ho gayi');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Hazri save nahi ho saki', 'error');
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !subject.trim()) {
      showToast('Naam aur mazmoon zaroori hai', 'error');
      return;
    }
    setSaving(true);
    try {
      await madrasaApi.createTeacher({
        full_name: fullName.trim(),
        phone: phone.trim(),
        subject: subject.trim(),
        monthly_salary: Number(salary) || 0,
      });
      await invalidate();
      setAddOpen(false);
      setFullName('');
      setPhone('');
      setSubject('');
      setSalary('30000');
      showToast('Naya ustad shamil ho gaya');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Ustad shamil nahi ho saka', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="اساتذہ کرام"
        subtitle="Teachers Directory & Daily Attendance"
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              person_add
            </span>
            <span>Naya Ustad</span>
          </button>
        }
      />

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <StatCard label="Kul Asatiza" value={data.teachers.filter((t) => t.is_active).length} tone="primary" />
        <StatCard
          label="Aaj Hazir"
          value={
            data.teachers.filter((t) => t.is_active && getTeacherStatus(t.id) === 'present').length
          }
          tone="success"
        />
        <StatCard label="Mahana Kul Tankhwah" value={formatRs(totalPayroll)} tone="accent" />
      </section>

      {data.teachers.length === 0 ? (
        <EmptyState title="Abhi koi ustad shamil nahi" icon="badge" />
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {data.teachers.map((t) => {
            const st = getTeacherStatus(t.id);
            return (
              <article
                key={t.id}
                className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">{t.full_name}</h2>
                    <p className="font-body text-body-md text-primary-ink">{t.subject}</p>
                    <p className="font-body text-body-sm text-on-surface-variant tabular-nums mt-1">
                      Tankhwah: {formatRs(t.monthly_salary)} • Shamil: {formatReadableDate(t.joined_on)}
                    </p>
                  </div>
                  {t.phone && (
                    <a
                      href={buildTelUrl(t.phone)}
                      aria-label={`Call ${t.full_name}`}
                      className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-md border border-outline bg-surface-variant text-on-surface hover:bg-primary-container hover:text-primary-ink font-label text-label-sm whitespace-nowrap shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        call
                      </span>
                      <span>Call</span>
                    </a>
                  )}
                </div>

                <div className="pt-gutter-sm border-t border-outline flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant">Aaj ki hazri:</span>
                  <div className="grid grid-cols-3 gap-gutter-xs">
                    {(['present', 'absent', 'leave'] as const).map((statusVal) => {
                      const label =
                        statusVal === 'present' ? 'Hazir' : statusVal === 'absent' ? 'Ghair hazir' : 'Chutti';
                      const activeClass =
                        statusVal === 'present'
                          ? 'bg-success text-on-success border-success'
                          : statusVal === 'absent'
                            ? 'bg-error text-on-error border-error'
                            : 'bg-warning text-on-warning border-warning';
                      return (
                        <button
                          key={statusVal}
                          type="button"
                          aria-pressed={st === statusVal}
                          onClick={() => handleMarkTeacherAttendance(t.id, statusVal)}
                          className={`min-h-[44px] px-2 rounded-md border font-label text-label-sm transition-colors ${
                            st === statusVal
                              ? activeClass
                              : 'bg-surface-variant text-on-surface border-outline hover:border-primary-ink'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <Modal open={addOpen} title="Naya Ustad Shamil Karein" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleCreateTeacher} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Naam *</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Mazmoon (Subject) *</span>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Phone</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Mahana Tankhwah (Rs)</span>
            <input
              type="number"
              min={0}
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
            />
          </label>
          <div className="flex justify-end gap-gutter-sm pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Mansookh
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              {saving ? 'Save...' : 'Save karein'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
