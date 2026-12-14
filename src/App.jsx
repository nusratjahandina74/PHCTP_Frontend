
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { createContext, useState, useEffect } from "react";
import DashboardLayout from "./pages/DashboardLayout";
import SchoolAdminDashboard from "./pages/SchoolAdminDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import StaffDashboard from "./pages/StaffDashboard";
import LandingPage from "./pages/LandingPage";
import NoticeList from "./pages/NoticeList";
import PaymentSandboxComplete from "./pages/PaymentSandboxComplete";
import PaymentResult from "./pages/PaymentResult";
import NoticeDetails from "./pages/NoticeDetails";
import BlogList from "./pages/BlogList";
import BlogDetails from "./pages/BlogDetails";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminNotices from "./pages/admin/Notices";
import AdminTeachers from "./pages/admin/Teachers";
import AdminStudents from "./pages/admin/Students";
import AdminSettings from "./pages/admin/Settings";
import ProfileSettings from "./pages/ProfileSettings";
import AdminStaff from "./pages/admin/AdminStaff";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminGuardians from "./pages/admin/Guardians";
import GuardianDashboard from "./pages/GuardianDashboard";
import AdminClassSubjects from "./pages/admin/ClassSubjects";
import AdminClassTeachers from "./pages/admin/ClassTeachers";
import TeacherAssignments from "./pages/admin/TeacherAssignments";
import ExamsPage from "./pages/ExamsPage";
import ExamDuties from "./pages/admin/ExamDuties";
import MyExamDuties from "./pages/teacher/MyExamDuties";
import AdminLeaves from "./pages/admin/Leaves";
import AdminFeesDues from "./pages/admin/FeesDues";
import MarksEntry from "./pages/MarksEntry";
import ReportCard from "./pages/ReportCard";
import VerifyResult from "./pages/VerifyResult";
import Payments from "./pages/student/Payments";
import StudentFees from "./pages/student/Fees";
import GuardianFees from "./pages/guardian/Fees";
import TeacherFeeStatus from "./pages/teacher/FeeStatus";
import FeesPaymentResult from "./pages/fees/FeesPaymentResult";
import Attendance from "./pages/teacher/Attendance";
import Routine from "./pages/Routine";
import MyLeaves from "./pages/MyLeaves";
import Unauthorized from "./pages/Unauthorized";
import LibraryPage from "./pages/admin/Library";
import MyLibrary from "./pages/student/Library";
import GuardianLibrary from "./pages/guardian/Library";
import StaffAttendanceOverview from "./pages/admin/StaffAttendanceOverview";
import StudentAttendanceOverview from "./pages/admin/StudentAttendanceOverview";
import AdmissionsPage from "./pages/admin/Admissions";
import IdCardsPage from "./pages/admin/IdCards";
import LandingEditor from "./pages/admin/LandingEditor";
import SliderManager from "./pages/admin/SliderManager";
import TickerManager from "./pages/admin/TickerManager";
import GalleryManager from "./pages/admin/GalleryManager";
import PublicAdmissionApply from "./pages/PublicAdmissionApply";
import PublicAdmissionTrack from "./pages/PublicAdmissionTrack";
import GuardianAdmissions from "./pages/guardian/Admissions";
import TeacherAdmissionMarks from "./pages/teacher/AdmissionMarks";
import AdmissionAnalytics from "./pages/admin/AdmissionAnalytics";
import SuperAdminPanel from "./pages/admin/SuperAdminPanel";
import SalaryStructure from "./pages/admin/hr/SalaryStructure";
import MonthlyPayroll from "./pages/admin/hr/MonthlyPayroll";
import IncomeExpense from "./pages/admin/accounts/IncomeExpense";
import FinancialReports from "./pages/admin/accounts/FinancialReports";
import MyPayslips from "./pages/MyPayslips";
import AuditLogs from "./pages/admin/AuditLogs";
import { getRole, isLoggedIn, getUser } from "./api/auth";
import { ThemeProvider } from "./contexts/ThemeContext";
import Register from "./pages/Auth/Register";
import ForgotPassword from "./pages/Auth/ForgotPassword";
import ResetPassword from "./pages/Auth/ResetPassword";
import VerifyEmail from "./pages/Auth/VerifyEmail";

// ---------------------------------------------------------------------------
// Phase P3 (additive): unified public website + enterprise (core / training /
// medical) portals. Nothing below alters the existing school routes — the new
// trees are registered alongside them.
// ---------------------------------------------------------------------------
import { OrgConfigProvider } from "./core/context/OrgConfigContext.jsx";
import { LanguageProvider } from "./core/context/LanguageContext.jsx";
import { ToastProvider } from "./core/components/toast.jsx";
import RequireCoreAuth from "./core/guards/PortalGuard.jsx";
import PublicLayout from "./core/pages/public/PublicLayout.jsx";
import SsoLandingPage from "./core/pages/public/SsoLandingPage.jsx";
import PublicProjectsPage from "./core/pages/public/ProjectsPage.jsx";
import TrainingLandingPage from "./core/pages/public/TrainingLandingPage.jsx";
import MedicalLandingPage from "./core/pages/public/MedicalLandingPage.jsx";
import PublicBranchesPage from "./core/pages/public/BranchesPage.jsx";
import { CoursesPage as PublicCoursesPage, CourseDetailPage as PublicCourseDetailPage } from "./core/pages/public/CoursesPage.jsx";
import PublicDoctorsPage from "./core/pages/public/DoctorsPage.jsx";
import PublicDonatePage from "./core/pages/public/DonatePage.jsx";
import { NewsPage as PublicNewsPage, NewsDetailPage as PublicNewsDetailPage } from "./core/pages/public/NewsPage.jsx";
import PublicContactPage from "./core/pages/public/ContactPage.jsx";
import PublicAboutPage from "./core/pages/public/AboutPage.jsx";
import PublicGalleryPage from "./core/pages/public/GalleryPage.jsx";
import PublicTransparencyPage from "./core/pages/public/TransparencyPage.jsx";
import PublicApplyPage from "./core/pages/public/ApplyPage.jsx";
import AdmissionFormPage from "./core/pages/public/AdmissionFormPage.jsx";
import { VerifyLandingPage, VerifyCertificatePage, VerifyHealthCardPage } from "./core/pages/public/VerifyPage.jsx";
import CoreBranchesPage from "./core/pages/core/BranchesPage.jsx";
import CoreIdentitiesPage from "./core/pages/core/IdentitiesPage.jsx";
import CoreCmsPage from "./core/pages/core/CmsPage.jsx";
import CoreOrganizationPage from "./core/pages/core/OrganizationPage.jsx";
import CoreLoginPage from "./core/pages/auth/CoreLoginPage.jsx";
import TrainingLoginPage from "./core/pages/auth/TrainingLoginPage.jsx";
import MedicalLoginPage from "./core/pages/auth/MedicalLoginPage.jsx";
import DonorDashboardPage from "./core/pages/donor/DonorDashboardPage.jsx";
import MyProfilePage from "./core/pages/profile/MyProfilePage.jsx";

// Phase P3 Step 3 — Vocational Training portal pages.
import TrainingLayout from "./core/pages/training/TrainingLayout.jsx";
import TrainingDashboard from "./core/pages/training/Dashboard.jsx";
import TrainingOverviewPage from "./core/pages/training/OverviewPage.jsx";
import TrainingCoursesPage from "./core/pages/training/CoursesPage.jsx";
import TrainingBatchesPage from "./core/pages/training/BatchesPage.jsx";
import TrainingTraineesPage from "./core/pages/training/TraineesPage.jsx";
import TrainingEnrollmentsPage from "./core/pages/training/EnrollmentsPage.jsx";
import TrainingAttendancePage from "./core/pages/training/AttendancePage.jsx";
import TrainingAssessmentsPage from "./core/pages/training/AssessmentsPage.jsx";
import TrainingFeesPage from "./core/pages/training/FeesPage.jsx";
import TrainingCertificatesPage from "./core/pages/training/CertificatesPage.jsx";

// Phase P3 Step 4 — Medical & Healthcare portal pages.
import MedicalLayout from "./core/pages/medical/MedicalLayout.jsx";
import MedicalDashboard from "./core/pages/medical/Dashboard.jsx";
import MedicalOverviewPage from "./core/pages/medical/OverviewPage.jsx";
import MedicalPatientsPage from "./core/pages/medical/PatientsPage.jsx";
import MedicalDoctorsPage from "./core/pages/medical/DoctorsPage.jsx";
import MedicalAppointmentsPage from "./core/pages/medical/AppointmentsPage.jsx";
import MedicalOpdPage from "./core/pages/medical/OpdPage.jsx";
import MedicalIpdPage from "./core/pages/medical/IpdPage.jsx";
import MedicalVitalsPage from "./core/pages/medical/VitalsPage.jsx";
import MedicalPrescriptionsPage from "./core/pages/medical/PrescriptionsPage.jsx";
import MedicalLabPage from "./core/pages/medical/LabPage.jsx";
import MedicalPharmacyPage from "./core/pages/medical/PharmacyPage.jsx";
import MedicalBillingPage from "./core/pages/medical/BillingPage.jsx";

// AdminDashboard now lives in ./pages/admin/AdminDashboard.jsx and fetches
// real, live counts from the backend instead of hardcoded placeholder numbers.

const AdminRoutine = () => <Routine />;
// Admin/SuperAdmin get the READ-ONLY overview; only teachers mark attendance.
const AdminAttendance = () => <StudentAttendanceOverview />;
const AdminExams = () => <ExamsPage />;
const AdminMarksEntry = () => <MarksEntry />;
const AdminReportCards = () => <ReportCard />;

export const AuthContext = createContext();

// Each standalone app opens its own dedicated landing page at "/". The path is
// supplied per app through VITE_HOME_PATH (core -> /site, school -> /school,
// training -> /site/training, medical -> /site/medical).
const HOME_PATH = import.meta.env.VITE_HOME_PATH || "/site";

function RequireAuth({ children }) {
  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  return children;
}

function RequireRole({ allowedRoles, children }) {
  const role = getRole();
  
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }
  
  if (!role) {
    return <Navigate to="/unauthorized" replace />;
  }
  
  if (!allowedRoles.includes(role)) {
    return <Navigate to="/unauthorized" replace />;
  }
  
  return children;
}

// /dashboard/students: teachers manage their class here; admins use /admin/students.
function StudentsHome() {
  const role = getRole();
  if (role === "teacher") return <AdminStudents />;
  if (role === "schoolAdmin" || role === "superAdmin") return <Navigate to="/admin/students" replace />;
  return <Navigate to="/unauthorized" replace />;
}

function RoleHome() {
  const role = getRole();
  if (role === "schoolAdmin" || role === "superAdmin")
    return <Navigate to="/admin/dashboard" replace />;
  if (role === "teacher") return <Navigate to="/dashboard/teacher" replace />;
  if (role === "student") return <Navigate to="/dashboard/student" replace />;
  if (role === "staff") return <Navigate to="/dashboard/staff-portal" replace />;
  if (role === "guardian") return <Navigate to="/dashboard/guardian" replace />;
  return <Navigate to="/login" replace />;
}

// Marks Entry is a teacher/admin module and lives under two role-scoped
// namespaces. A bare /marks-entry URL is redirected to the correct one;
// student / guardian / staff are bounced to their own dashboard. (Typing
// /marks-entry directly can therefore never expose the module to a role
// that must not see it.)
function MarksEntryHome() {
  const role = getRole();
  if (role === "schoolAdmin" || role === "superAdmin")
    return <Navigate to="/admin/marks-entry" replace />;
  if (role === "teacher") return <Navigate to="/dashboard/marks" replace />;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const userData = getUser();
      setUser(userData);
    } catch (err) {
      console.error("[App] Error loading user from localStorage", err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <LanguageProvider>
      <OrgConfigProvider>
        <ToastProvider>
          <AuthContext.Provider value={{ user, setUser }}>
            <BrowserRouter>
              <Routes>
          {/* Root → GBSKS unified public website. The public site is now the
              default landing experience for everyone (admins, staff, teachers,
              doctors, trainers, students and visitors); its top nav carries a
              prominent Login button. The legacy School Management System
              landing page is preserved untouched at /school. */}
          <Route path="/" element={<Navigate to={HOME_PATH} replace />} />
          <Route path="/school" element={<LandingPage />} />
          {/* Cross-app single sign-on hand-off landing (see core/api/crossApp.js). */}
          <Route path="/sso" element={<SsoLandingPage />} />

          {/* Public pages */}
          <Route path="/notices" element={<NoticeList />} />
          <Route path="/admission/apply/:schoolId" element={<PublicAdmissionApply />} />
          <Route path="/admission/track/:schoolId" element={<PublicAdmissionTrack />} />
          <Route path="/notices/:id" element={<NoticeDetails />} />
          <Route path="/blog" element={<BlogList />} />
          <Route path="/blog/:id" element={<BlogDetails />} />
          {/* Unified /login renders the project PHCTP login, identical to
              /core-login — never the old school login page. Also expose the
              slash-style aliases /core/login and /training/login. */}
          <Route path="/login" element={<CoreLoginPage />} />
          <Route path="/core/login" element={<CoreLoginPage />} />
          <Route path="/training/login" element={<CoreLoginPage />} />
          {/* SECURITY LOCKDOWN: public registration is disabled. Accounts
              are created top-down only (superAdmin -> School+schoolAdmin,
              schoolAdmin -> teacher/staff/student). Any old /register link
              redirects straight to /login. */}
          <Route path="/register" element={<Navigate to="/login" replace />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          {/* PUBLIC (no login): the QR code printed on every report card links
              here with a signed token. Supports the spec path
              /verify/report-card/:token plus the ?token= query form. */}
          <Route path="/verify/report-card/:token" element={<VerifyResult />} />
          <Route path="/verify-result" element={<VerifyResult />} />

          {/* Project-scoped login portals. Core/Training/Medical each get their
              own login surface that never falls back to school login. */}
          <Route path="/core-login" element={<CoreLoginPage />} />
          <Route path="/training-login" element={<TrainingLoginPage />} />
          <Route path="/medical-login" element={<MedicalLoginPage />} />

          {/* Donor dashboard — donor role only (Super Admin may also access). */}
          <Route
            path="/donor/dashboard"
            element={
              <RequireCoreAuth roles={["donor"]}>
                <DonorDashboardPage />
              </RequireCoreAuth>
            }
          />
          <Route path="/unauthorized" element={<Unauthorized />} />
          {/* Bare /marks-entry URL — redirected to the correct role-scoped
              namespace (student/guardian/staff land on their dashboard). */}
          <Route
            path="/marks-entry"
            element={
              <RequireAuth>
                <MarksEntryHome />
              </RequireAuth>
            }
          />
          <Route path="/payments/sandbox-complete" element={<PaymentSandboxComplete />} />
          <Route path="/payment/result" element={<PaymentResult />} />
          {/* PUBLIC (no login): where the bKash / SSLCommerz checkout returns the
              browser for the Fees & Dues module. Contract (backend redirect):
              /fees-dues/payment-result?payment=success|failed|cancelled&message=… */}
          <Route path="/fees-dues/payment-result" element={<FeesPaymentResult />} />
          {/* Spec-path aliases: /guardian/fees, /student/fees and the teacher
              class-teacher status view are role-guarded and land on the
              sidebar-wrapped /dashboard/* routes. */}
          <Route
            path="/guardian/fees"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["guardian"]}>
                  <Navigate to="/dashboard/guardian/fees" replace />
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/student/fees"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["student"]}>
                  <Navigate to="/dashboard/student/fees" replace />
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/teacher/fee-status"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["teacher"]}>
                  <Navigate to="/dashboard/teacher/fee-status" replace />
                </RequireRole>
              </RequireAuth>
            }
          />

          <Route
            path="/admin"
            element={
              <RequireAuth>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <RequireRole allowedRoles={["schoolAdmin", "superAdmin"]}>
                  <AdminDashboard />
                </RequireRole>
              }
            />
            <Route
              path="notices"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminNotices />
                </RequireRole>
              }
            />
            <Route
              path="teachers"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminTeachers />
                </RequireRole>
              }
            />
            <Route
              path="students"
              element={
                // schoolAdmin: view / edit / delete (no Add). superAdmin: view all schools + full rights.
                <RequireRole allowedRoles={["schoolAdmin", "superAdmin"]}>
                  <AdminStudents />
                </RequireRole>
              }
            />
            <Route
              path="staff"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminStaff />
                </RequireRole>
              }
            />
            <Route
              path="guardians"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminGuardians />
                </RequireRole>
              }
            />
            <Route
              path="class-subjects"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminClassSubjects />
                </RequireRole>
              }
            />
            <Route
              path="class-teachers"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminClassTeachers />
                </RequireRole>
              }
            />
            <Route
              path="teacher-assignments"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <TeacherAssignments />
                </RequireRole>
              }
            />
            <Route
              path="routine"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminRoutine />
                </RequireRole>
              }
            />
            <Route
              path="attendance"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminAttendance />
                </RequireRole>
              }
            />
            <Route
              path="exams"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminExams />
                </RequireRole>
              }
            />
            <Route
              path="exam-duties"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <ExamDuties />
                </RequireRole>
              }
            />
            <Route
              path="leaves"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminLeaves />
                </RequireRole>
              }
            />
            <Route
              path="fees-dues"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <AdminFeesDues />
                </RequireRole>
              }
            />
            <Route
              path="library"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <LibraryPage />
                </RequireRole>
              }
            />
            <Route
              path="admissions"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdmissionsPage />
                </RequireRole>
              }
            />
            <Route
              path="admission-analytics"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <AdmissionAnalytics />
                </RequireRole>
              }
            />
            <Route
              path="landing-page"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <LandingEditor />
                </RequireRole>
              }
            />
            <Route
              path="ticker"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <TickerManager />
                </RequireRole>
              }
            />
            <Route
              path="slider-images"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <SliderManager />
                </RequireRole>
              }
            />
            <Route
              path="gallery-images"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <GalleryManager />
                </RequireRole>
              }
            />
            <Route
              path="id-cards"
              element={
                <RequireRole allowedRoles={["schoolAdmin", "staff"]}>
                  <IdCardsPage />
                </RequireRole>
              }
            />
            <Route
              path="super-admin"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <SuperAdminPanel />
                </RequireRole>
              }
            />
            {/* HR & Payroll + Accounts (centralised finance — superAdmin only) */}
            <Route
              path="hr/salary-structure"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <SalaryStructure />
                </RequireRole>
              }
            />
            <Route
              path="hr/payroll"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <MonthlyPayroll />
                </RequireRole>
              }
            />
            <Route
              path="accounts/income-expense"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <IncomeExpense />
                </RequireRole>
              }
            />
            <Route
              path="accounts/reports"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <FinancialReports />
                </RequireRole>
              }
            />
            <Route
              path="audit-logs"
              element={
                <RequireRole allowedRoles={["superAdmin"]}>
                  <AuditLogs />
                </RequireRole>
              }
            />
            <Route
              path="marks-entry"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminMarksEntry />
                </RequireRole>
              }
            />
            <Route
              path="report-cards"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminReportCards />
                </RequireRole>
              }
            />
            <Route
              path="school-settings"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminSettings />
                </RequireRole>
              }
            />
            <Route
              path="profile"
              element={
                <RequireRole allowedRoles={["schoolAdmin", "superAdmin"]}>
                  <ProfileSettings />
                </RequireRole>
              }
            />
            <Route
              path="report-card"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <ReportCard />
                </RequireRole>
              }
            />
            <Route
              path="staff-attendance"
              element={
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <StaffAttendanceOverview />
                </RequireRole>
              }
            />
          </Route>

          {/* Also add these routes under /dashboard for consistency, just in case */}
          <Route
            path="/dashboard/teachers"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminTeachers />
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/dashboard/notices"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminNotices />
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/dashboard/settings"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminSettings />
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/dashboard/staff"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["schoolAdmin"]}>
                  <AdminStaff />
                </RequireRole>
              </RequireAuth>
            }
          />

          {/* Protected dashboard */}
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <DashboardLayout />
              </RequireAuth>
            }
          >
            <Route index element={<RoleHome />} />

            {/* Role-specific dashboards */}
            <Route
              path="school-admin"
              element={
                <RequireRole allowedRoles={["schoolAdmin", "superAdmin"]}>
                  <SchoolAdminDashboard />
                </RequireRole>
              }
            />
            <Route
              path="teacher"
              element={
                <RequireRole allowedRoles={["teacher"]}>
                  <TeacherDashboard />
                </RequireRole>
              }
            />
            <Route
              path="student"
              element={
                <RequireRole allowedRoles={["student"]}>
                  <StudentDashboard />
                </RequireRole>
              }
            />
            {/* NOTE: path is "staff-portal" (not "staff") because
                /dashboard/staff is already used by the admin-facing
                "manage staff records" page (AdminStaff) elsewhere in
                this router — using the same path would silently
                shadow one of the two routes. */}
            <Route
              path="staff-portal"
              element={
                <RequireRole allowedRoles={["staff"]}>
                  <StaffDashboard />
                </RequireRole>
              }
            />
            <Route
              path="guardian"
              element={
                <RequireRole allowedRoles={["guardian"]}>
                  <GuardianDashboard />
                </RequireRole>
              }
            />
            <Route
              path="guardian/fees"
              element={
                <RequireRole allowedRoles={["guardian"]}>
                  <GuardianFees />
                </RequireRole>
              }
            />
            <Route
              path="guardian/admissions"
              element={
                <RequireRole allowedRoles={["guardian"]}>
                  <GuardianAdmissions />
                </RequireRole>
              }
            />
            <Route
              path="admission-marks"
              element={
                <RequireRole allowedRoles={["teacher"]}>
                  <TeacherAdmissionMarks />
                </RequireRole>
              }
            />
            <Route
              path="student/fees"
              element={
                <RequireRole allowedRoles={["student"]}>
                  <StudentFees />
                </RequireRole>
              }
            />
            <Route
              path="teacher/fee-status"
              element={
                <RequireRole allowedRoles={["teacher"]}>
                  <TeacherFeeStatus />
                </RequireRole>
              }
            />
            {/* Library: student + teacher share one self-service page; guardian gets a read-only one. */}
            <Route
              path="library"
              element={
                <RequireRole allowedRoles={["student", "teacher"]}>
                  <MyLibrary />
                </RequireRole>
              }
            />
            <Route
              path="guardian/library"
              element={
                <RequireRole allowedRoles={["guardian"]}>
                  <GuardianLibrary />
                </RequireRole>
              }
            />

            {/* These were briefly missing from this tree (accidentally
                removed while cleaning up an unrelated duplicate-route
                issue) — every non-admin role's own sidebar links to them
                under /dashboard/*, using the same shared components the
                /admin/* versions use. */}
            <Route
              path="routine"
              element={
                <RequireRole allowedRoles={["student", "teacher", "schoolAdmin", "superAdmin"]}>
                  <Routine />
                </RequireRole>
              }
            />
            <Route
              path="exam-duties"
              element={
                <RequireRole allowedRoles={["teacher"]}>
                  <MyExamDuties />
                </RequireRole>
              }
            />
            {/* Students: class teachers add / view / edit / delete their OWN class (backend enforces the scope).
                Admins are sent to their own page, which has no "Add Student". */}
            <Route path="students" element={<StudentsHome />} />
            <Route
              path="attendance"
              element={
                <RequireRole allowedRoles={["teacher"]}>
                  <Attendance />
                </RequireRole>
              }
            />
            <Route
              path="exams"
              element={
                <RequireRole allowedRoles={["teacher", "schoolAdmin", "superAdmin"]}>
                  <ExamsPage />
                </RequireRole>
              }
            />
            <Route
              path="profile"
              element={
                <RequireRole allowedRoles={["student", "teacher", "guardian", "staff", "schoolAdmin", "superAdmin"]}>
                  <ProfileSettings />
                </RequireRole>
              }
            />

            {/* Exam & Mark Entry (schoolAdmin + subject/class teachers).
                Super Admin is intentionally excluded — use the read-only
                /admin/marks-entry school-selector view instead. */}
            <Route
              path="marks"
              element={
                <RequireRole allowedRoles={["schoolAdmin", "teacher"]}>
                  <MarksEntry />
                </RequireRole>
              }
            />

            {/* Report Card (all roles) */}
            <Route path="report-card" element={<ReportCard />} />
            <Route
              path="payments"
              element={
                <RequireRole allowedRoles={["student"]}>
                  <Payments />
                </RequireRole>
              }
            />
            <Route
              path="my-payslips"
              element={
                <RequireRole allowedRoles={["teacher", "staff"]}>
                  <MyPayslips />
                </RequireRole>
              }
            />
            <Route
              path="my-leaves"
              element={
                <RequireRole allowedRoles={["teacher", "staff"]}>
                  <MyLeaves />
                </RequireRole>
              }
            />
          </Route>

          {/* ============================================================
              Phase P3 — PUBLIC WEBSITE (no auth). Registered additively;
              the school routes above are untouched.
              ============================================================ */}
          <Route path="/site" element={<PublicLayout />}>
            {/* /site has no page of its own in this standalone app — send visitors straight to
                the project landing page so "Public website" never shows a blank screen. */}
            <Route index element={<Navigate to="/site/training" replace />} />
            <Route path="projects/:key" element={<PublicProjectsPage />} />
            <Route path="training" element={<TrainingLandingPage />} />
            <Route path="medical" element={<MedicalLandingPage />} />
            <Route path="branches" element={<PublicBranchesPage />} />
            <Route path="courses" element={<PublicCoursesPage />} />
            <Route path="courses/:id" element={<PublicCourseDetailPage />} />
            <Route path="doctors" element={<PublicDoctorsPage />} />
            <Route path="donate" element={<PublicDonatePage />} />
            <Route path="news" element={<PublicNewsPage />} />
            <Route path="news/:slug" element={<PublicNewsDetailPage />} />
            <Route path="contact" element={<PublicContactPage />} />
            <Route path="about" element={<PublicAboutPage />} />
            <Route path="gallery" element={<PublicGalleryPage />} />
            <Route path="transparency" element={<PublicTransparencyPage />} />
            <Route path="apply" element={<PublicApplyPage />} />
            <Route path="admission" element={<AdmissionFormPage />} />
            <Route path="verify" element={<VerifyLandingPage />} />
          </Route>
          {/* Standalone QR targets — scannable without login, no site chrome. */}
          <Route path="/verify" element={<VerifyLandingPage />} />
          <Route path="/verify/certificate/:token" element={<VerifyCertificatePage />} />
          <Route path="/verify/health-card/:token" element={<VerifyHealthCardPage />} />

          {/* ============================================================
              PHCTP has NO /core console. This standalone app is the PHCTP
              project's single unified Super Admin panel at /training — the
              project Super Admin (gbsksphctp@gmail.com) owns 100% of the
              project's creation/editing there. Any stray /core link is
              redirected to /training.
              ============================================================ */}
          {/* My Profile is also reachable at /core/profile (rendered inside this app's
              own console). This is more specific than the /core/* redirect below. */}
          <Route path="/core/profile" element={<RequireCoreAuth><TrainingLayout /></RequireCoreAuth>}>
            <Route index element={<MyProfilePage />} />
          </Route>
          <Route path="/core" element={<Navigate to="/training" replace />} />
          <Route path="/core/*" element={<Navigate to="/training" replace />} />

          {/* ============================================================
              Phase P3 Step 3 — VOCATIONAL TRAINING PORTAL.
              Training Admin / Trainer / Trainee share this console; the
              backend RBAC gates the individual actions and branch isolation
              keeps each branch's data private.
              ============================================================ */}
          <Route
            path="/training"
            element={
              <RequireCoreAuth projects={["training"]}>
                <TrainingLayout />
              </RequireCoreAuth>
            }
          >
            <Route index element={<TrainingDashboard />} />
            <Route path="profile" element={<MyProfilePage />} />
            <Route path="overview" element={<TrainingOverviewPage />} />
            <Route path="courses" element={<TrainingCoursesPage />} />
            <Route path="batches" element={<TrainingBatchesPage />} />
            <Route path="trainees" element={<TrainingTraineesPage />} />
            <Route path="enrollments" element={<TrainingEnrollmentsPage />} />
            <Route path="attendance" element={<TrainingAttendancePage />} />
            <Route path="assessments" element={<TrainingAssessmentsPage />} />
            <Route path="fees" element={<TrainingFeesPage />} />
            <Route path="certificates" element={<TrainingCertificatesPage />} />
            {/* Project Super Admin administration — branches, users & roles and
                the PHCTP landing-page CMS. Visible to the project Super Admin
                (always allowed) and the Training Admin role; the backend RBAC
                enforces the same rule. */}
            <Route path="branches" element={<RequireCoreAuth roles={["trainingadmin"]}><CoreBranchesPage /></RequireCoreAuth>} />
            <Route path="users" element={<RequireCoreAuth roles={["trainingadmin"]}><CoreIdentitiesPage /></RequireCoreAuth>} />
            <Route path="cms" element={<RequireCoreAuth roles={["trainingadmin"]}><CoreCmsPage projectSlug="training" /></RequireCoreAuth>} />
            <Route path="organization" element={<RequireCoreAuth roles={["trainingadmin"]}><CoreOrganizationPage /></RequireCoreAuth>} />
          </Route>

          {/* ============================================================
              Phase P3 Step 4 — MEDICAL & HEALTHCARE PORTAL.
              Medical Admin / Doctor / Nurse / Pharmacist / Receptionist /
              Patient share this console; the backend RBAC + branch isolation
              gate every action.
              ============================================================ */}
          <Route
            path="/medical"
            element={
              <RequireCoreAuth projects={["medical"]}>
                <MedicalLayout />
              </RequireCoreAuth>
            }
          >
            <Route index element={<MedicalDashboard />} />
            <Route path="profile" element={<MyProfilePage />} />
            <Route path="overview" element={<MedicalOverviewPage />} />
            <Route path="patients" element={<MedicalPatientsPage />} />
            <Route path="doctors" element={<MedicalDoctorsPage />} />
            <Route path="appointments" element={<MedicalAppointmentsPage />} />
            <Route path="opd" element={<MedicalOpdPage />} />
            <Route path="ipd" element={<MedicalIpdPage />} />
            <Route path="vitals" element={<MedicalVitalsPage />} />
            <Route path="prescriptions" element={<MedicalPrescriptionsPage />} />
            <Route path="lab" element={<MedicalLabPage />} />
            <Route path="pharmacy" element={<MedicalPharmacyPage />} />
            <Route path="billing" element={<MedicalBillingPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
            </BrowserRouter>
          </AuthContext.Provider>
        </ToastProvider>
      </OrgConfigProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

