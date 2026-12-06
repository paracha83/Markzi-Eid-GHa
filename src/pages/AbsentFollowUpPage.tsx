import { useState } from 'react';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusChip } from '../components/ui/StatusChip';
import { ContactButtons } from '../components/ui/ContactButtons';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { Modal } from '../components/ui/Modal';
import { interpolateMessageTemplate } from '../utils/whatsapp';
import { filterStudentsForRole, getAllowedClassesForUser } from '../utils/roleScope';
import { formatReadableDate, getLocalDateString } from '../utils/date';
import type { ContactMethod, Student } from '../types/database';

export function AbsentFollowUpPage() {
  const { data, isLoading } = useMadrasaData();
  const invalidate = useInvalidateMadrasa();
  const { user } = useAuth();
  const { role } = useRole();
  const { showToast } = useToast();

  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString());
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [customMessage, setCustomMessage] = useState('');
  const [customMessagesByStudent, setCustomMessagesByStudent] = useState<Record<string, string>>({});

  if (isLoading || !data) return <LoadingState message="Ghair hazir talba load ho rahe hain..." />;

  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));
  const monthPrefix = selectedDate.slice(0, 7);
  const allowedClassIds = getAllowedClassesForUser(user?.id, role, data.teachers, data.classes).map(
    (c) => c.id,
  );
  const scopedStudents = filterStudentsForRole(data.students, role, allowedClassIds);

  const absentIds = new Set(
    data.attendance
      .filter((a) => a.attendance_date === selectedDate && a.status === 'absent')
      .map((a) => a.student_id),
  );

  const absentStudents = scopedStudents.filter((s) => s.is_active && absentIds.has(s.id));

  const getDefaultMessage = (st: Student) =>
    customMessagesByStudent[st.id] ??
    interpolateMessageTemplate(data.madrasa_settings.wa_absent_template, {
      father: st.father_name,
      student: st.full_name,
      class: classMap.get(st.class_id) || '',
      date: formatReadableDate(selectedDate),
      madrasa: data.madrasa_settings.madrasa_name,
    });

  const handleContact = async (studentId: string, method: ContactMethod) => {
    try {
      await madrasaApi.logAbsenceContact(studentId, selectedDate, method, user?.id ?? null);
      await invalidate();
      showToast('Rabta status "Rabta hua" update ho gaya');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Rabta record nahi ho saka', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="غیر حاضر طلبہ سے رابطہ"
        subtitle={`Absent Follow Up • ${absentStudents.length} ghair hazir`}
        backTo="/dashboard"
        actions={
          <input
            type="date"
            aria-label="Tareekh chunein"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
          />
        }
      />

      {absentStudents.length === 0 ? (
        <EmptyState
          title="Aaj koi ghair hazir nahi, Alhamdulillah"
          subtitle="Tamam hazri lagaye gaye talba aaj hazir ya chutti par hain."
          icon="verified"
        />
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {absentStudents.map((st) => {
            const clsName = classMap.get(st.class_id) || '';
            const monthlyAbsences = data.attendance.filter(
              (a) =>
                a.student_id === st.id &&
                a.status === 'absent' &&
                a.attendance_date.startsWith(monthPrefix),
            ).length;
            const contactsToday = data.absence_contacts.filter(
              (c) => c.student_id === st.id && c.contact_date === selectedDate,
            );
            const contacted = contactsToday.length > 0;
            const message = getDefaultMessage(st);

            return (
              <article
                key={st.id}
                className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-label text-label-sm text-primary-ink tabular-nums">
                        {st.admission_no} • {clsName}
                      </span>
                      <h2 className="font-headline text-headline-sm text-on-surface">{st.full_name}</h2>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        Walid: {st.father_name} • {st.phone}
                      </p>
                    </div>
                    <StatusChip
                      label={contacted ? 'Rabta hua' : 'Rabta nahi hua'}
                      tone={contacted ? 'success' : 'warning'}
                      icon={contacted ? 'check_circle' : 'pending'}
                    />
                  </div>

                  <p className="font-label text-label-sm text-error tabular-nums mt-1">
                    Is mahine ke ghair hazir din: {monthlyAbsences}
                  </p>

                  <div className="mt-1 p-gutter-sm rounded bg-surface-variant/70 border border-outline">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        WhatsApp Message Preview:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStudent(st);
                          setCustomMessage(message);
                        }}
                        className="font-label text-label-sm text-primary-ink hover:underline"
                      >
                        Edit message
                      </button>
                    </div>
                    <p className="font-body text-body-sm text-on-surface">{message}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-gutter-sm border-t border-outline">
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {contacted ? `${contactsToday[contactsToday.length - 1].method.toUpperCase()} kiya gaya` : 'Fori rabta karein'}
                  </span>
                  <ContactButtons
                    phone={st.phone}
                    studentName={st.full_name}
                    whatsappEnabled={st.whatsapp_enabled}
                    whatsappMessage={message}
                    countryCode={data.madrasa_settings.country_code}
                    onContact={(method) => handleContact(st.id, method)}
                  />
                </div>
              </article>
            );
          })}
        </section>
      )}

      <Modal
        open={Boolean(editingStudent)}
        title="WhatsApp Message Badlein"
        subtitle={editingStudent ? `${editingStudent.full_name} ke walid ke liye` : undefined}
        onClose={() => setEditingStudent(null)}
      >
        <div className="flex flex-col gap-gutter-md">
          <textarea
            rows={4}
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            className="w-full px-gutter-md py-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
          />
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Mansookh
            </button>
            <button
              type="button"
              onClick={() => {
                if (editingStudent) {
                  setCustomMessagesByStudent((prev) => ({
                    ...prev,
                    [editingStudent.id]: customMessage,
                  }));
                  showToast('Message tayyar ho gaya');
                }
                setEditingStudent(null);
              }}
              className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              Message Mehfooz Karein
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
