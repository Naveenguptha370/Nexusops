import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Skeleton } from "@/components/common";
import { AppShell } from "@/components/layout/AppShell";

const WorkspaceOverviewPage = lazy(() => import("@/features/dashboard/WorkspaceOverviewPage"));

function PageLoader() {
  return (
    <div className="space-y-4">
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
          <Route element={<AppShell />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<WorkspaceOverviewPage />} />
            <Route path="*" element={<WorkspaceOverviewPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
