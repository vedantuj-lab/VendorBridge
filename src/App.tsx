import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { UserRole } from './types/vendorbridge';

// Public Pages
import {
  LandingPage,
  AboutPage,
  HowItWorksPage,
  SolutionsPage,
  ContactPage,
  LegalPage,
} from './pages/PublicPages';

// Auth Pages
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
} from './pages/AuthPages';

// MSME Workspace Pages
import {
  MsmeDashboardPage,
  MsmeProfilePage,
  MsmeProductsPage,
  MsmeDocumentsPage,
  MsmeReadinessPage,
  MsmeRecommendationsPage,
  MsmeMentorshipPage,
  MsmeMatchesPage,
  MsmeIntroductionsPage,
  MsmeOpportunitiesPage,
  MsmeNotificationsPage,
  MsmeSettingsPage,
  MsmeProgressPage,
} from './pages/MsmeWorkspace';

// Buyer Workspace Pages
import {
  BuyerDashboardPage,
  BuyerProfilePage,
  BuyerRequirementsPage,
  BuyerCreateRequirementPage,
  BuyerSuppliersPage,
  BuyerMatchesPage,
  BuyerIntroductionsPage,
  BuyerFeedbackPage,
  BuyerOpportunitiesPage,
  BuyerNotificationsPage,
  BuyerSettingsPage,
} from './pages/BuyerWorkspace';

// Admin Workspace Pages
import {
  AdminDashboardPage,
  AdminUsersOrgsPage,
  AdminProgrammesPage,
  AdminParticipantsAttendancePage,
  AdminMentorsPage,
  AdminReadinessDocsPage,
  AdminMatchingOversightPage,
  AdminPipelineOutcomesPage,
  AdminReportsPage,
  AdminAuditLogsPage,
  AdminSettingsPage,
} from './pages/AdminWorkspace';

function ProtectedRoute({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const { user, loadingConfig } = useAuth();

  if (loadingConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <p className="text-sm font-medium animate-pulse">Initializing VendorBridge Security Context...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?role=${allowedRole}`} replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/solutions" element={<SolutionsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<LegalPage type="privacy" />} />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* MSME Role-Specific Protected Routes */}
          <Route path="/msme/dashboard" element={<ProtectedRoute allowedRole="msme"><MsmeDashboardPage /></ProtectedRoute>} />
          <Route path="/msme/progress" element={<ProtectedRoute allowedRole="msme"><MsmeProgressPage /></ProtectedRoute>} />
          <Route path="/msme/profile" element={<ProtectedRoute allowedRole="msme"><MsmeProfilePage /></ProtectedRoute>} />
          <Route path="/msme/products" element={<ProtectedRoute allowedRole="msme"><MsmeProductsPage /></ProtectedRoute>} />
          <Route path="/msme/documents" element={<ProtectedRoute allowedRole="msme"><MsmeDocumentsPage /></ProtectedRoute>} />
          <Route path="/msme/readiness" element={<ProtectedRoute allowedRole="msme"><MsmeReadinessPage /></ProtectedRoute>} />
          <Route path="/msme/recommendations" element={<ProtectedRoute allowedRole="msme"><MsmeRecommendationsPage /></ProtectedRoute>} />
          <Route path="/msme/mentorship" element={<ProtectedRoute allowedRole="msme"><MsmeMentorshipPage /></ProtectedRoute>} />
          <Route path="/msme/matches" element={<ProtectedRoute allowedRole="msme"><MsmeMatchesPage /></ProtectedRoute>} />
          <Route path="/msme/introductions" element={<ProtectedRoute allowedRole="msme"><MsmeIntroductionsPage /></ProtectedRoute>} />
          <Route path="/msme/opportunities" element={<ProtectedRoute allowedRole="msme"><MsmeOpportunitiesPage /></ProtectedRoute>} />
          <Route path="/msme/notifications" element={<ProtectedRoute allowedRole="msme"><MsmeNotificationsPage /></ProtectedRoute>} />
          <Route path="/msme/settings" element={<ProtectedRoute allowedRole="msme"><MsmeSettingsPage /></ProtectedRoute>} />

          {/* Buyer Role-Specific Protected Routes */}
          <Route path="/buyer/dashboard" element={<ProtectedRoute allowedRole="buyer"><BuyerDashboardPage /></ProtectedRoute>} />
          <Route path="/buyer/profile" element={<ProtectedRoute allowedRole="buyer"><BuyerProfilePage /></ProtectedRoute>} />
          <Route path="/buyer/requirements" element={<ProtectedRoute allowedRole="buyer"><BuyerRequirementsPage /></ProtectedRoute>} />
          <Route path="/buyer/requirements/create" element={<ProtectedRoute allowedRole="buyer"><BuyerCreateRequirementPage /></ProtectedRoute>} />
          <Route path="/buyer/suppliers" element={<ProtectedRoute allowedRole="buyer"><BuyerSuppliersPage /></ProtectedRoute>} />
          <Route path="/buyer/matches" element={<ProtectedRoute allowedRole="buyer"><BuyerMatchesPage /></ProtectedRoute>} />
          <Route path="/buyer/introductions" element={<ProtectedRoute allowedRole="buyer"><BuyerIntroductionsPage /></ProtectedRoute>} />
          <Route path="/buyer/feedback" element={<ProtectedRoute allowedRole="buyer"><BuyerFeedbackPage /></ProtectedRoute>} />
          <Route path="/buyer/opportunities" element={<ProtectedRoute allowedRole="buyer"><BuyerOpportunitiesPage /></ProtectedRoute>} />
          <Route path="/buyer/notifications" element={<ProtectedRoute allowedRole="buyer"><BuyerNotificationsPage /></ProtectedRoute>} />
          <Route path="/buyer/settings" element={<ProtectedRoute allowedRole="buyer"><BuyerSettingsPage /></ProtectedRoute>} />

          {/* Admin / Programme Manager Role-Specific Protected Routes */}
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRole="admin"><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/programme-manager/dashboard" element={<ProtectedRoute allowedRole="admin"><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/programme-manager/actions" element={<ProtectedRoute allowedRole="admin"><AdminMentorsPage /></ProtectedRoute>} />
          <Route path="/programme-manager/outcomes" element={<ProtectedRoute allowedRole="admin"><AdminPipelineOutcomesPage section="outcomes" /></ProtectedRoute>} />
          <Route path="/admin/actions" element={<ProtectedRoute allowedRole="admin"><AdminMentorsPage /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute allowedRole="admin"><AdminUsersOrgsPage view="users" /></ProtectedRoute>} />
          <Route path="/admin/organisations" element={<ProtectedRoute allowedRole="admin"><AdminUsersOrgsPage view="organisations" /></ProtectedRoute>} />
          <Route path="/admin/programmes" element={<ProtectedRoute allowedRole="admin"><AdminProgrammesPage /></ProtectedRoute>} />
          <Route path="/admin/participants" element={<ProtectedRoute allowedRole="admin"><AdminParticipantsAttendancePage mode="participants" /></ProtectedRoute>} />
          <Route path="/admin/attendance" element={<ProtectedRoute allowedRole="admin"><AdminParticipantsAttendancePage mode="attendance" /></ProtectedRoute>} />
          <Route path="/admin/mentors" element={<ProtectedRoute allowedRole="admin"><AdminMentorsPage /></ProtectedRoute>} />
          <Route path="/admin/readiness" element={<ProtectedRoute allowedRole="admin"><AdminReadinessDocsPage /></ProtectedRoute>} />
          <Route path="/admin/matching" element={<ProtectedRoute allowedRole="admin"><AdminMatchingOversightPage /></ProtectedRoute>} />
          <Route path="/admin/introductions" element={<ProtectedRoute allowedRole="admin"><AdminPipelineOutcomesPage section="introductions" /></ProtectedRoute>} />
          <Route path="/admin/opportunities" element={<ProtectedRoute allowedRole="admin"><AdminPipelineOutcomesPage section="opportunities" /></ProtectedRoute>} />
          <Route path="/admin/outcomes" element={<ProtectedRoute allowedRole="admin"><AdminPipelineOutcomesPage section="outcomes" /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute allowedRole="admin"><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute allowedRole="admin"><AdminReportsPage /></ProtectedRoute>} />
          <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRole="admin"><AdminAuditLogsPage /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute allowedRole="admin"><AdminSettingsPage /></ProtectedRoute>} />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
