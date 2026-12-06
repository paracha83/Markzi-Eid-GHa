import type { AttendanceRecord, AttendanceStatus, Student } from '../types/database';

export function nextAdmissionNo(existingAdmissionNos: string[]): string {
  let maxNum = 0;
  for (const code of existingAdmissionNos) {
    const match = /^A-(\d+)$/i.exec(code.trim());
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `A-${String(next).padStart(3, '0')}`;
}

export function nextReceiptNo(existingReceiptNos: string[], prefix: 'R' | 'D' = 'R'): string {
  let maxNum = 0;
  const rx = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  for (const code of existingReceiptNos) {
    const match = rx.exec(code.trim());
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `${prefix}-${String(next).padStart(4, '0')}`;
}

export interface AttendanceSummary {
  totalActive: number;
  present: number;
  absent: number;
  leave: number;
  unmarked: number;
  percentage: number;
}

export function computeAttendanceSummary(
  students: Student[],
  records: AttendanceRecord[],
  targetDate: string,
  classId?: string,
): AttendanceSummary {
  const active = students.filter(
    (s) => s.is_active && (!classId || s.class_id === classId),
  );
  const activeIds = new Set(active.map((s) => s.id));
  const statusMap = new Map<string, AttendanceStatus>();
  for (const r of records) {
    if (r.attendance_date === targetDate && activeIds.has(r.student_id)) {
      statusMap.set(r.student_id, r.status);
    }
  }

  let present = 0;
  let absent = 0;
  let leave = 0;

  for (const s of active) {
    const st = statusMap.get(s.id);
    if (st === 'present') present += 1;
    else if (st === 'absent') absent += 1;
    else if (st === 'leave') leave += 1;
  }

  const totalActive = active.length;
  const unmarked = Math.max(0, totalActive - (present + absent + leave));
  const percentage = totalActive > 0 ? Math.round((present / totalActive) * 100) : 0;

  return {
    totalActive,
    present,
    absent,
    leave,
    unmarked,
    percentage,
  };
}

export interface StudentValidationInput {
  full_name: string;
  father_name: string;
  class_id: string;
  phone: string;
  monthly_fee: number;
  discount: number;
}

export interface StudentValidationErrors {
  full_name?: string;
  father_name?: string;
  class_id?: string;
  phone?: string;
  monthly_fee?: string;
  discount?: string;
}

export function validateStudentInput(input: StudentValidationInput): StudentValidationErrors {
  const errors: StudentValidationErrors = {};
  if (!input.full_name.trim()) {
    errors.full_name = 'Talib ka naam zaroori hai';
  }
  if (!input.father_name.trim()) {
    errors.father_name = 'Walid ka naam zaroori hai';
  }
  if (!input.class_id.trim()) {
    errors.class_id = 'Class chunein';
  }
  const phoneDigits = input.phone.replace(/\D/g, '');
  if (!phoneDigits || phoneDigits.length < 10) {
    errors.phone = 'Durust phone number likhein (kam az kam 10 hindsay)';
  }
  if (Number.isNaN(input.monthly_fee) || input.monthly_fee < 0) {
    errors.monthly_fee = 'Fees 0 ya zyada honi chahiye';
  }
  if (Number.isNaN(input.discount) || input.discount < 0) {
    errors.discount = 'Riaayat 0 ya zyada honi chahiye';
  }
  return errors;
}
