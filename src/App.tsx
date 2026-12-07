/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { RoleGuard } from './components/layout/RoleGuard';
import { LoadingState } from './components/ui/LoadingState';
import { ROUTE_ROLES } from './hooks/useRole';

const WelcomePage = lazy(() => import('./pages/WelcomePage').then((m) => ({ default: m.WelcomePage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const InitialAdminSetupPage = lazy(() => import('./pages/InitialAdminSetupPage').then((m) => ({ default: m.InitialAdminSetupPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const StudentsListPage = lazy(() => import('./pages/StudentsListPage').then((m) => ({ default: m.StudentsListPage })));
const StudentFormPage = lazy(() => import('./pages/StudentFormPage').then((m) => ({ default: m.StudentFormPage })));
const StudentProfilePage = lazy(() => import('./pages/StudentProfilePage').then((m) => ({ default: m.StudentProfilePage })));
const DailyAttendancePage = lazy(() => import('./pages/DailyAttendancePage').then((m) => ({ default: m.DailyAttendancePage })));
const AbsentFollowUpPage = lazy(() => import('./pages/AbsentFollowUpPage').then((m) => ({ default: m.AbsentFollowUpPage })));
const SabaqTrackerPage = lazy(() => import('./pages/SabaqTrackerPage').then((m) => ({ default: m.SabaqTrackerPage })));
const FeesOverviewPage = lazy(() => import('./pages/FeesOverviewPage').then((m) => ({ default: m.FeesOverviewPage })));
const FeeReceiptPage = lazy(() => import('./pages/FeeReceiptPage').then((m) => ({ default: m.FeeReceiptPage })));
const TeachersPage = lazy(() => import('./pages/TeachersPage').then((m) => ({ default: m.TeachersPage })));
const ExamsResultsEntryPage = lazy(() => import('./pages/ExamsResultsEntryPage').then((m) => ({ default: m.ExamsResultsEntryPage })));
const ResultCardPage = lazy(() => import('./pages/ResultCardPage').then((m) => ({ default: m.ResultCardPage })));
const TimeTablePage = lazy(() => import('./pages/TimeTablePage').then((m) => ({ default: m.TimeTablePage })));
const AnnouncementsPage = lazy(() => import('./pages/AnnouncementsPage').then((m) => ({ default: m.AnnouncementsPage })));
const DonationsPage = lazy(() => import('./pages/DonationsPage').then((m) => ({ default: m.DonationsPage })));
const ExpensesAccountsPage = lazy(() => import('./pages/ExpensesAccountsPage').then((m) => ({ default: m.ExpensesAccountsPage })));
const ReportsCenterPage = lazy(() => import('./pages/ReportsCenterPage').then((m) => ({ default: m.ReportsCenterPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingState message="Safha load ho raha hai..." />
      </div>
    );
  }
  return <Navigate to={user ? '/dashboard' : '/welcome'} replace />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense
              fallback={
                <div className="min-h-screen bg-background flex items-center justify-center">
                  <LoadingState message="Safha load ho raha hai..." />
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<RootRedirect />} />
                <Route path="/welcome" element={<WelcomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/setup" element={<InitialAdminSetupPage />} />

                <Route
                  path="/admin"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/admin']}>
                      <AdminDashboardPage />
                    </RoleGuard>
                  }
                />

                <Route
                  path="/dashboard"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/dashboard']}>
                      <DashboardPage />
                    </RoleGuard>
                  }
                />

                <Route
                  path="/students"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/students']}>
                      <StudentsListPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/students/new"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/students/new']}>
                      <StudentFormPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/students/:id/edit"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/students/edit']}>
                      <StudentFormPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/students/:id"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/students/profile']}>
                      <StudentProfilePage />
                    </RoleGuard>
                  }
                />

                <Route
                  path="/attendance"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/attendance']}>
                      <DailyAttendancePage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/absent-follow-up"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/absent-follow-up']}>
                      <AbsentFollowUpPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/sabaq"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/sabaq']}>
                      <SabaqTrackerPage />
                    </RoleGuard>
                  }
                />

                <Route
                  path="/fees"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/fees']}>
                      <FeesOverviewPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/fees/receipt/:paymentId"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/fees/receipt']}>
                      <FeeReceiptPage />
                    </RoleGuard>
                  }
                />

                <Route
                  path="/teachers"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/teachers']}>
                      <TeachersPage />
                    </RoleGuard>
                  }
                />

                <Route
                  path="/exams"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/exams']}>
                      <ExamsResultsEntryPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/exams/:examId/result/:studentId"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/exams/result']}>
                      <ResultCardPage />
                    </RoleGuard>
                  }
                />

                <Route
                  path="/time-table"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/time-table']}>
                      <TimeTablePage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/announcements"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/announcements']}>
                      <AnnouncementsPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/donations"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/donations']}>
                      <DonationsPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/expenses"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/expenses']}>
                      <ExpensesAccountsPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/reports"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/reports']}>
                      <ReportsCenterPage />
                    </RoleGuard>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <RoleGuard allowedRoles={ROUTE_ROLES['/settings']}>
                      <SettingsPage />
                    </RoleGuard>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
