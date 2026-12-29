import { createBrowserRouter } from "react-router-dom";
import { RequireAuth } from "./guards/RequireAuth/RequireAuth";
import { RequireOwner } from "./guards/RequireOwner/RequireOwner";
import { RequireTeamMember } from "./guards/RequireTeamMember/RequireTeamMember";
import { RequireSection } from "./guards/RequireSection/RequireSection";
import { AppShell } from "./templates/AppShell/AppShell";
import { LandingPage } from "./pages/LandingPage/LandingPage";
import { LoginPage } from "./pages/LoginPage/LoginPage";
import { ClaimInvitePage } from "./pages/ClaimInvitePage/ClaimInvitePage";
import { RegisterPage } from "./pages/RegisterPage/RegisterPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage/ResetPasswordPage";
import { LegalPage } from "./pages/LegalPage/LegalPage";
import { ClientPortalPage } from "./pages/ClientPortalPage/ClientPortalPage";
import { DashboardPage } from "./pages/DashboardPage/DashboardPage";
import { ClientsPage } from "./pages/ClientsPage/ClientsPage";
import { ContentPlanPage } from "./pages/ContentPlanPage/ContentPlanPage";
import { FinancePage } from "./pages/FinancePage/FinancePage";
import { AnalyticsPage } from "./pages/AnalyticsPage/AnalyticsPage";
import { ReportsPage } from "./pages/ReportsPage/ReportsPage";
import { MySalaryPage } from "./pages/MySalaryPage/MySalaryPage";
import { PlanPage } from "./pages/PlanPage/PlanPage";
import { TargetPage } from "./pages/TargetPage/TargetPage";
import { TeamPage } from "./pages/TeamPage/TeamPage";
import { SettingsPage } from "./pages/SettingsPage/SettingsPage";

/**
 * New modules add a sibling route here and a nav entry in
 * `config/navItems.ts` — see frontend CLAUDE.md "Adding a new module".
 */
export const router = createBrowserRouter([
  // The public front page; signed-out visitors to the root address land here.
  { path: "/welcome", element: <LandingPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/claim-invite", element: <ClaimInvitePage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "/forgot-password", element: <ForgotPasswordPage /> },
  // The emailed reset link lands here as /reset-password?token=…
  { path: "/reset-password", element: <ResetPasswordPage /> },
  // Public, linked from the sign-up consent line.
  { path: "/terms", element: <LegalPage document="terms" /> },
  { path: "/privacy", element: <LegalPage document="privacy" /> },
  // The client cabinet: public, opened from the private link the agency sends.
  { path: "/portal/:token", element: <ClientPortalPage /> },
  {
    path: "/",
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: "clients",
        element: (
          <RequireSection section="CLIENTS">
            <ClientsPage />
          </RequireSection>
        ),
      },
      {
        path: "content",
        element: (
          <RequireSection section="CONTENT">
            <ContentPlanPage />
          </RequireSection>
        ),
      },
      {
        path: "target",
        element: (
          <RequireSection section="TARGET">
            <TargetPage />
          </RequireSection>
        ),
      },
      {
        path: "finance",
        element: (
          <RequireSection section="FINANCE">
            <FinancePage />
          </RequireSection>
        ),
      },
      {
        path: "analytics",
        element: (
          <RequireSection section="ANALYTICS">
            <AnalyticsPage />
          </RequireSection>
        ),
      },
      {
        path: "reports",
        element: (
          <RequireSection section="ANALYTICS">
            <ReportsPage />
          </RequireSection>
        ),
      },
      // Team members only (owners/freelancers are redirected to Overview, matching the nav).
      // There is no grant to check: the backend takes the member from the token and
      // shows only the caller's own payouts.
      {
        path: "my-salary",
        element: (
          <RequireTeamMember>
            <MySalaryPage />
          </RequireTeamMember>
        ),
      },
      {
        path: "team",
        element: (
          <RequireOwner>
            <TeamPage />
          </RequireOwner>
        ),
      },
      // Everyone connects their own Telegram; the account owner also switches sections and sets payment details.
      { path: "settings", element: <SettingsPage /> },
      // Every signed-in user: a member reads their agency owner's plan, and anyone may leave a review.
      { path: "plan", element: <PlanPage /> },
    ],
  },
]);
