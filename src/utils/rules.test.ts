import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePhoneForWhatsApp,
  interpolateMessageTemplate,
  buildWhatsAppUrl,
  buildTelUrl,
} from './whatsapp.ts';
import { calculateGrade, getGradeRemark, calculateExamStats, calculateStudentRank } from './grade.ts';
import {
  calculatePayableFee,
  calculateMonthlyFeeSummary,
  summarizeDonationsWithZakatIsolation,
  calculateMonthlyAccountsSummary,
  formatRs,
} from './finance.ts';
import {
  nextAdmissionNo,
  nextReceiptNo,
  computeAttendanceSummary,
  validateStudentInput,
} from './studentRules.ts';
import type { AttendanceRecord, Donation, Expense, FeePayment, Student } from '../types/database';

test('WhatsApp phone normalization & template interpolation', () => {
  assert.equal(normalizePhoneForWhatsApp('0300-1234567', '92'), '923001234567');
  assert.equal(normalizePhoneForWhatsApp('0092 321 9998877', '92'), '923219998877');
  assert.equal(normalizePhoneForWhatsApp('+92 333 5556667', '92'), '923335556667');

  const msg = interpolateMessageTemplate(
    'Assalamu alaikum {father} sahab. Aap ka bacha {student} ({class}) aaj {date} ko {madrasa} mein ghair hazir hai.',
    {
      father: 'Abdul Rehman',
      student: 'Muhammad Hamza',
      class: 'Hifz',
      date: '2026-12-02',
      madrasa: 'Jamia Noor-ul-Quran',
    },
  );
  assert.ok(msg.includes('Abdul Rehman sahab'));
  assert.ok(msg.includes('Muhammad Hamza (Hifz)'));

  const url = buildWhatsAppUrl('03001234567', 'Salam', '92');
  assert.equal(url, 'https://wa.me/923001234567?text=Salam');
  assert.equal(buildTelUrl('0300-1234567'), 'tel:03001234567');
  assert.equal(normalizePhoneForWhatsApp('', '92'), '');
});

test('Grading, remarks, zero-total edge cases, class average, pass percentage, and rank math', () => {
  assert.equal(calculateGrade(95, 100), 'A+');
  assert.equal(calculateGrade(85, 100), 'A');
  assert.equal(calculateGrade(72, 100), 'B');
  assert.equal(calculateGrade(64, 100), 'C');
  assert.equal(calculateGrade(45, 100), 'D');
  assert.equal(calculateGrade(39, 100), 'Fail');
  assert.equal(calculateGrade(50, 0), 'Fail');

  assert.equal(getGradeRemark(92), 'Mumtaz');
  assert.equal(getGradeRemark(82), 'Jayyid Jiddan');
  assert.equal(getGradeRemark(71), 'Jayyid');
  assert.equal(getGradeRemark(62), 'Maqbool');
  assert.equal(getGradeRemark(45), 'Pass');
  assert.equal(getGradeRemark(25), 'Mehnat Zaroori');

  const emptyStats = calculateExamStats([]);
  assert.equal(emptyStats.totalStudents, 0);
  assert.equal(emptyStats.classAveragePct, 0);
  assert.equal(emptyStats.passPercentage, 0);

  const stats = calculateExamStats([
    { student_id: 's1', marks_obtained: 96, total_marks: 100 },
    { student_id: 's2', marks_obtained: 80, total_marks: 100 },
    { student_id: 's3', marks_obtained: 34, total_marks: 100 },
  ]);
  assert.equal(stats.totalStudents, 3);
  assert.equal(stats.highestMarks, 96);
  assert.equal(stats.passCount, 2);
  assert.equal(stats.passPercentage, 67);
  assert.equal(stats.classAveragePct, 70);

  const rank = calculateStudentRank(
    [
      { student_id: 's1', obtained: 290 },
      { student_id: 's2', obtained: 282 },
      { student_id: 's3', obtained: 260 },
    ],
    's2',
  );
  assert.equal(rank.rank, 2);
  assert.equal(rank.ordinal, '2nd');
});

test('Fee payable math and strict Zakat fund isolation', () => {
  assert.equal(calculatePayableFee(2000, 500), 1500);
  assert.equal(calculatePayableFee(1000, 1500), 0);
  assert.equal(formatRs(1500), 'Rs 1,500');

  const students: Student[] = [
    {
      id: 'st1',
      admission_no: 'A-001',
      full_name: 'Bilal',
      father_name: 'Omar',
      class_id: 'c1',
      phone: '03001112223',
      whatsapp_enabled: true,
      address: 'Lahore',
      date_of_birth: '2014-01-01',
      photo_url: null,
      monthly_fee: 2000,
      discount: 500,
      paras_completed: 10,
      is_active: true,
      created_at: '2026-01-01',
    },
    {
      id: 'st2',
      admission_no: 'A-002',
      full_name: 'Zaid',
      father_name: 'Hasan',
      class_id: 'c1',
      phone: '03002223334',
      whatsapp_enabled: true,
      address: 'Lahore',
      date_of_birth: '2015-01-01',
      photo_url: null,
      monthly_fee: 1500,
      discount: 0,
      paras_completed: 5,
      is_active: true,
      created_at: '2026-01-01',
    },
  ];

  const payments: FeePayment[] = [
    {
      id: 'fp1',
      student_id: 'st1',
      fee_month: '2026-12-01',
      amount: 1500,
      payment_method: 'cash',
      receipt_no: 'R-0001',
      received_by: 'u1',
      paid_at: '2026-12-02',
      created_at: '2026-12-02',
    },
  ];

  const feeSummary = calculateMonthlyFeeSummary(students, payments, '2026-12-01');
  assert.equal(feeSummary.totalExpected, 3000);
  assert.equal(feeSummary.totalCollected, 1500);
  assert.equal(feeSummary.totalPending, 1500);
  assert.equal(feeSummary.paidCount, 1);
  assert.equal(feeSummary.pendingCount, 1);

  const donations: Donation[] = [
    {
      id: 'd1',
      donor_name: 'Haji Akram',
      donation_type: 'zakat',
      amount: 50000,
      donation_date: '2026-12-01',
      receipt_no: 'D-0001',
      note: 'Zakat',
      created_by: 'u1',
      created_at: '2026-12-01',
    },
    {
      id: 'd2',
      donor_name: 'Tariq Sahab',
      donation_type: 'sadqat',
      amount: 10000,
      donation_date: '2026-12-02',
      receipt_no: 'D-0002',
      note: 'Sadqa',
      created_by: 'u1',
      created_at: '2026-12-02',
    },
  ];

  const zSummary = summarizeDonationsWithZakatIsolation(donations);
  assert.equal(zSummary.zakatTotal, 50000);
  assert.equal(zSummary.generalAndOtherTotal, 10000);

  const expenses: Expense[] = [
    {
      id: 'ex1',
      category: 'utilities',
      amount: 4000,
      expense_date: '2026-12-02',
      note: 'Bijli bill',
      created_by: 'u1',
      created_at: '2026-12-02',
    },
  ];

  const accounts = calculateMonthlyAccountsSummary(payments, donations, expenses, '2026-12');
  // Operational income MUST NOT mix zakatTotal (50,000) into operational balance!
  assert.equal(accounts.totalOperationalIncome, 11500);
  assert.equal(accounts.zakatFundIsolated, 50000);
  assert.equal(accounts.netBalance, 7500);
});

test('Admission numbering, attendance summary, and student validation', () => {
  assert.equal(nextAdmissionNo(['A-001', 'A-014', 'A-248']), 'A-249');
  assert.equal(nextAdmissionNo([]), 'A-001');
  assert.equal(nextReceiptNo(['R-0230', 'R-0231'], 'R'), 'R-0232');

  const students: Student[] = [
    {
      id: '1', admission_no: 'A-001', full_name: 'S1', father_name: 'F1', class_id: 'c1',
      phone: '03001112221', whatsapp_enabled: true, address: '', date_of_birth: '', photo_url: null,
      monthly_fee: 1000, discount: 0, paras_completed: 2, is_active: true, created_at: '',
    },
    {
      id: '2', admission_no: 'A-002', full_name: 'S2', father_name: 'F2', class_id: 'c1',
      phone: '03001112222', whatsapp_enabled: true, address: '', date_of_birth: '', photo_url: null,
      monthly_fee: 1000, discount: 0, paras_completed: 2, is_active: true, created_at: '',
    },
    {
      id: '3', admission_no: 'A-003', full_name: 'S3', father_name: 'F3', class_id: 'c1',
      phone: '03001112223', whatsapp_enabled: true, address: '', date_of_birth: '', photo_url: null,
      monthly_fee: 1000, discount: 0, paras_completed: 2, is_active: false, created_at: '',
    },
  ];

  const att: AttendanceRecord[] = [
    { id: 'a1', student_id: '1', attendance_date: '2026-12-02', status: 'present', marked_by: null, created_at: '' },
    { id: 'a2', student_id: '2', attendance_date: '2026-12-02', status: 'absent', marked_by: null, created_at: '' },
  ];

  const sum = computeAttendanceSummary(students, att, '2026-12-02');
  assert.equal(sum.totalActive, 2);
  assert.equal(sum.present, 1);
  assert.equal(sum.absent, 1);
  assert.equal(sum.percentage, 50);

  const badErr = validateStudentInput({
    full_name: '',
    father_name: 'F',
    class_id: '',
    phone: '123',
    monthly_fee: -10,
    discount: 0,
  });
  assert.ok(badErr.full_name);
  assert.ok(badErr.class_id);
  assert.ok(badErr.phone);
  assert.ok(badErr.monthly_fee);
});
