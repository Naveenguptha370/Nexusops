import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Skeleton } from "@/components/common";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/routes/ProtectedRoute";

const LoginPage = lazy(() => import("@/features/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/features/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("@/features/auth/ForgotPasswordPage"));
const ProfilePage = lazy(() => import("@/features/auth/ProfilePage"));
const ExecutiveDashboardPage = lazy(
  () => import("@/features/dashboard/ExecutiveDashboardPage")
);
const ProjectsPage = lazy(() => import("@/features/projects/ProjectsPage"));
const ProjectDetailPage = lazy(() => import("@/features/projects/ProjectDetailPage"));
const TasksPage = lazy(() => import("@/features/tasks/TasksPage"));
const TeamPage = lazy(() => import("@/features/team/TeamPage"));
const TimeTrackingPage = lazy(() => import("@/features/time-tracking/TimeTrackingPage"));
const AnalyticsPage = lazy(() => import("@/features/analytics/AnalyticsPage"));
const AutomationPage = lazy(() => import("@/features/automation/AutomationPage"));
const NotificationsPage = lazy(() => import("@/features/notifications/NotificationsPage"));
const AdminPage = lazy(() => import("@/features/admin/AdminPage"));

function PageLoader() {
  return (
    <div className="space-y-4 p-6">
      <Skeleton className="h-8 w-56" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<ExecutiveDashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/time-tracking" element={<TimeTrackingPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/automation" element={<AutomationPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["super_admin", "org_admin"]}>
                  <AdminPage />
                </ProtectedRoute>
              }
            />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<ExecutiveDashboardPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
