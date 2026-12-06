import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canManageTimetableForRole,
  filterExamsForRole,
  filterStudentsForRole,
  getAllowedClassesForUser,
  getTeacherClassIds,
} from './roleScope.ts';
import type { Exam, MadrasaClass, Student, Teacher } from '../types/database';

const teachers: Teacher[] = [
  {
    id: 't1',
    full_name: 'Qari Bilal',
    phone: '03001112221',
    subject: 'Hifz',
    monthly_salary: 25000,
    profile_id: 'u-teacher-1',
    is_active: true,
    joined_on: '2026-01-01',
    created_at: '2026-01-01',
  },
  {
    id: 't2',
    full_name: 'Qari inactive',
    phone: '03001112222',
    subject: 'Nazra',
    monthly_salary: 20000,
    profile_id: 'u-teacher-inactive',
    is_active: false,
    joined_on: '2026-01-01',
    created_at: '2026-01-01',
  },
];

const classes: MadrasaClass[] = [
  { id: 'c-hifz', name: 'Hifz', teacher_id: 't1', created_at: '2026-01-01' },
  { id: 'c-nazra', name: 'Nazra', teacher_id: 't2', created_at: '2026-01-01' },
  { id: 'c-qaida', name: 'Qaida', teacher_id: null, created_at: '2026-01-01' },
];

const students: Student[] = [
  {
    id: 's1',
    admission_no: 'A-001',
    full_name: 'Hamza',
    father_name: 'Tariq',
    class_id: 'c-hifz',
    phone: '03001234567',
    whatsapp_enabled: true,
    address: '',
    date_of_birth: null,
    photo_url: null,
    monthly_fee: 1500,
    discount: 0,
    paras_completed: 5,
    is_active: true,
    created_at: '2026-01-01',
  },
  {
    id: 's2',
    admission_no: 'A-002',
    full_name: 'Zain',
    father_name: 'Akram',
    class_id: 'c-nazra',
    phone: '03001234568',
    whatsapp_enabled: true,
    address: '',
    date_of_birth: null,
    photo_url: null,
    monthly_fee: 1500,
    discount: 0,
    paras_completed: 2,
    is_active: true,
    created_at: '2026-01-01',
  },
];

const exams: Exam[] = [
  { id: 'e1', name: 'Hifz Monthly', exam_type: 'monthly', class_id: 'c-hifz', exam_date: '2026-12-01', created_at: '' },
  { id: 'e2', name: 'Nazra Monthly', exam_type: 'monthly', class_id: 'c-nazra', exam_date: '2026-12-01', created_at: '' },
];

test('Teacher class scoping resolves only active assigned classes', () => {
  assert.deepEqual(getTeacherClassIds('u-teacher-1', 'teacher', teachers, classes), ['c-hifz']);
  assert.deepEqual(getTeacherClassIds('u-teacher-inactive', 'teacher', teachers, classes), []);
  assert.deepEqual(getTeacherClassIds('u-unassigned', 'teacher', teachers, classes), []);
  assert.deepEqual(getTeacherClassIds('u-admin', 'admin', teachers, classes), []);

  const teacherClasses = getAllowedClassesForUser('u-teacher-1', 'teacher', teachers, classes);
  assert.deepEqual(teacherClasses.map((c) => c.id), ['c-hifz']);

  const adminClasses = getAllowedClassesForUser('u-admin', 'admin', teachers, classes);
  assert.equal(adminClasses.length, 3);
});

test('Students and exams filter by allowed class IDs for teacher only', () => {
  const teacherStudents = filterStudentsForRole(students, 'teacher', ['c-hifz']);
  assert.deepEqual(teacherStudents.map((s) => s.id), ['s1']);

  const emptyTeacherStudents = filterStudentsForRole(students, 'teacher', []);
  assert.equal(emptyTeacherStudents.length, 0);

  const adminStudents = filterStudentsForRole(students, 'admin', []);
  assert.equal(adminStudents.length, 2);

  const teacherExams = filterExamsForRole(exams, 'teacher', ['c-hifz']);
  assert.deepEqual(teacherExams.map((e) => e.id), ['e1']);

  const adminExams = filterExamsForRole(exams, 'admin', []);
  assert.equal(adminExams.length, 2);
});

test('Timetable write access is strictly admin only', () => {
  assert.equal(canManageTimetableForRole('admin'), true);
  assert.equal(canManageTimetableForRole('teacher'), false);
  assert.equal(canManageTimetableForRole('accountant'), false);
  assert.equal(canManageTimetableForRole(undefined), false);
});
