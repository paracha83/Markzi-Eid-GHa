import type { AppRole } from '../types/database';
import { useAuth } from './useAuth';
import { canManageTimetableForRole } from '../utils/roleScope';

export const ROUTE_ROLES: Record<string, AppRole[]> = {
  '/admin': ['admin'],
  '/dashboard': ['admin', 'teacher', 'accountant'],
  '/students': ['admin', 'teacher', 'accountant'],
  '/students/new': ['admin'],
  '/students/edit': ['admin'],
  '/students/profile': ['admin', 'teacher', 'accountant'],
  '/attendance': ['admin', 'teacher'],
  '/absent-follow-up': ['admin', 'teacher'],
  '/sabaq': ['admin', 'teacher'],
  '/fees': ['admin', 'accountant'],
  '/fees/receipt': ['admin', 'accountant'],
  '/teachers': ['admin'],
  '/exams': ['admin', 'teacher'],
  '/exams/result': ['admin', 'teacher'],
  '/time-table': ['admin', 'teacher'],
  '/announcements': ['admin', 'teacher', 'accountant'],
  '/donations': ['admin', 'accountant'],
  '/expenses': ['admin', 'accountant'],
  '/reports': ['admin', 'teacher', 'accountant'],
  '/settings': ['admin'],
};

export function isRoleAllowed(role: AppRole | undefined, allowedRoles: AppRole[]): boolean {
  if (!role) return false;
  return allowedRoles.includes(role);
}

export function useRole() {
  const { user } = useAuth();
  const role = user?.role;

  return {
    role,
    isAdmin: role === 'admin',
    isTeacher: role === 'teacher',
    isAccountant: role === 'accountant',
    canAddEditStudents: role === 'admin',
    canAttendanceAndSabaq: role === 'admin' || role === 'teacher',
    canExams: role === 'admin' || role === 'teacher',
    canFeesAndAccounts: role === 'admin' || role === 'accountant',
    canUndoFee: role === 'admin',
    canWriteAnnouncements: role === 'admin',
    canManageTeachers: role === 'admin',
    canManageTimetable: canManageTimetableForRole(role),
    canManageSettings: role === 'admin',
    canViewReports: role === 'admin' || role === 'accountant' || role === 'teacher',
  };
}
