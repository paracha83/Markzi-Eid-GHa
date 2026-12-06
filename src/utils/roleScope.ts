import type { AppRole, Exam, MadrasaClass, Student, Teacher } from '../types/database';

export function getTeacherClassIds(
  userId: string | undefined,
  role: AppRole | undefined,
  teachers: Teacher[],
  classes: MadrasaClass[],
): string[] {
  if (role !== 'teacher' || !userId) return [];
  const matchingTeacherIds = new Set(
    teachers
      .filter((t) => t.is_active && t.profile_id === userId)
      .map((t) => t.id),
  );
  if (matchingTeacherIds.size === 0) return [];
  return classes
    .filter((c) => Boolean(c.teacher_id && matchingTeacherIds.has(c.teacher_id)))
    .map((c) => c.id);
}

export function getAllowedClassesForUser(
  userId: string | undefined,
  role: AppRole | undefined,
  teachers: Teacher[],
  classes: MadrasaClass[],
): MadrasaClass[] {
  if (role !== 'teacher') return classes;
  const allowedIds = new Set(getTeacherClassIds(userId, role, teachers, classes));
  return classes.filter((c) => allowedIds.has(c.id));
}

export function filterStudentsForRole(
  students: Student[],
  role: AppRole | undefined,
  allowedClassIds: string[],
): Student[] {
  if (role !== 'teacher') return students;
  const set = new Set(allowedClassIds);
  return students.filter((s) => set.has(s.class_id));
}

export function filterExamsForRole(
  exams: Exam[],
  role: AppRole | undefined,
  allowedClassIds: string[],
): Exam[] {
  if (role !== 'teacher') return exams;
  const set = new Set(allowedClassIds);
  return exams.filter((e) => set.has(e.class_id));
}

export function canManageTimetableForRole(role: AppRole | undefined): boolean {
  return role === 'admin';
}
