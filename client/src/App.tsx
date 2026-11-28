import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ToastProvider } from "@/components/ui/toast";
import { AppLayout } from "@/components/layout/AppLayout";

import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";
import DashboardPage from "@/pages/DashboardPage";
import ApplicationsListPage from "@/pages/applications/ApplicationsListPage";
import ApplicationFormPage from "@/pages/applications/ApplicationFormPage";
import ApplicationDetailPage from "@/pages/applications/ApplicationDetailPage";
import FollowUpsPage from "@/pages/FollowUpsPage";
import InterviewsPage from "@/pages/InterviewsPage";
import RecruitersPage from "@/pages/RecruitersPage";
import ResumeLibraryPage from "@/pages/ResumeLibraryPage";
import CalendarPage from "@/pages/CalendarPage";
import AnalyticsPage from "@/pages/AnalyticsPage";
import SettingsPage from "@/pages/SettingsPage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">Loading CareerTrack…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user, isLoading } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <RegisterPage />} />

      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/applications" element={<ApplicationsListPage />} />
                <Route path="/applications/new" element={<ApplicationFormPage />} />
                <Route path="/applications/:id/edit" element={<ApplicationFormPage />} />
                <Route path="/applications/:id" element={<ApplicationDetailPage />} />
                <Route path="/followups" element={<FollowUpsPage />} />
                <Route path="/interviews" element={<InterviewsPage />} />
                <Route path="/recruiters" element={<RecruitersPage />} />
                <Route path="/resumes" element={<ResumeLibraryPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AppLayout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
