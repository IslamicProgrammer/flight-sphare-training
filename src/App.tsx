import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { DataProvider } from "@/contexts/DataContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Competencies from "./pages/Competencies";
import PilotProfile from "./pages/PilotProfile";
import TrainingPrograms from "./pages/TrainingPrograms";
import CreateProgram from "./pages/CreateProgram";
import ProgramDetail from "./pages/ProgramDetail";
import Assessment from "./pages/Assessment";
import CreateTest from "./pages/CreateTest";
import Automation from "./pages/Automation";
import References from "./pages/References";
import Reports from "./pages/Reports";
import SettingsPage from "./pages/Settings";
import UserManagement from "./pages/UserManagement";
import Discussion from "./pages/Discussion";
import CreateExamDocument from "./pages/CreateExamDocument";
import PilotCompetenceForm from "./pages/PilotCompetenceForm";
import PilotCompetenceFormNonTech from "./pages/PilotCompetenceFormNonTech";
import CustomFormBuilder from "./pages/CustomFormBuilder";
import CustomFormFreeBuilder from "./pages/CustomFormFreeBuilder";
import OverlayFormBuilder from "./pages/OverlayFormBuilder";
import CustomFormFill from "./pages/CustomFormFill";
import InstructorCompetenceForm from "./pages/InstructorCompetenceForm";
import ExamReport from "./pages/ExamReport";
import ExamAnalytics from "./pages/ExamAnalytics";
import Documents from "./pages/Documents";
import CrewPlanning from "./pages/CrewPlanning";
import AnalyticsModule from "./pages/AnalyticsModule";
import CompetenceReport from "./pages/CompetenceReport";
import QualificationControl from "./pages/QualificationControl";
import FormAnalytics from "./pages/FormAnalytics";
import FormRemarks from "./pages/FormRemarks";
import Onboarding from "./pages/Onboarding";
import EMarket from "./pages/EMarket";
import PilotDashboard from "./pages/PilotDashboard";
import KPI from "./pages/KPI";
import NotFound from "./pages/NotFound";
import GroundTrainingFFS from "./pages/GroundTrainingFFS";
import SimulatorRefreshA from "./pages/SimulatorRefreshA";
import SimulatorCheckA from "./pages/SimulatorCheckA";
import FFSTrainingForm from "./pages/FFSTrainingForm";
import PersonalFile from "./pages/PersonalFile";
import PersonalFileDetail from "./pages/PersonalFileDetail";

const queryClient = new QueryClient();

const RoleRedirect = () => {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'cadet') return <Navigate to="/personal-file" replace />;
  return <Navigate to="/qualification-control" replace />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <DataProvider>
          <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/" element={<RoleRedirect />} />
              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/training" element={<TrainingPrograms />} />
                <Route path="/training/create" element={<CreateProgram />} />
                <Route path="/training/detail" element={<ProgramDetail />} />
                <Route path="/competencies" element={<Competencies />} />
                <Route path="/competencies/exam/create" element={<CreateExamDocument />} />
                <Route path="/competencies/pilot-competence/create" element={<PilotCompetenceForm />} />
                <Route path="/competencies/pilot-competence-nontech/create" element={<PilotCompetenceFormNonTech />} />
                <Route path="/competencies/custom/builder" element={<CustomFormBuilder />} />
                <Route path="/competencies/custom/free" element={<CustomFormFreeBuilder />} />
                <Route path="/competencies/overlay/new" element={<OverlayFormBuilder />} />
                <Route path="/competencies/overlay/:id" element={<OverlayFormBuilder />} />
                <Route path="/competencies/overlay/:id/fill" element={<OverlayFormBuilder />} />
                <Route path="/competencies/custom/:id/fill" element={<CustomFormFill />} />
                <Route path="/competencies/instructor-competence/create" element={<InstructorCompetenceForm />} />
                <Route path="/competencies/ground-training-ffs/create" element={<GroundTrainingFFS />} />
                <Route path="/competencies/simulator-refresh-a/create" element={<SimulatorRefreshA />} />
                <Route path="/competencies/simulator-check-a/create" element={<SimulatorCheckA />} />
                <Route path="/competencies/ffs-training/create" element={<FFSTrainingForm />} />
                <Route path="/competencies/exam/report" element={<ExamReport />} />
                <Route path="/competencies/exam/analytics" element={<ExamAnalytics />} />
                <Route path="/competencies/:id" element={<PilotProfile />} />
                <Route path="/assessment" element={<Assessment />} />
                <Route path="/assessment/create" element={<CreateTest />} />
                <Route path="/documents" element={<Documents />} />
                <Route path="/automation" element={<Automation />} />
                <Route path="/references" element={<References />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/crew-planning" element={<CrewPlanning />} />
                <Route path="/analytics-module" element={<AnalyticsModule />} />
                <Route path="/competencies/competence-report" element={<CompetenceReport />} />
                <Route path="/qualification-control" element={<QualificationControl />} />
                <Route path="/analytics-module/form-analytics" element={<FormAnalytics />} />
                <Route path="/analytics-module/form-remarks" element={<FormRemarks />} />
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/e-market" element={<EMarket />} />
                <Route path="/pilot-dashboard" element={<PilotDashboard />} />
                <Route path="/kpi" element={<KPI />} />
                <Route path="/personal-file" element={<ProtectedRoute allowedRoles={['admin','training_manager','auditor','cadet']}><PersonalFile /></ProtectedRoute>} />
                <Route path="/personal-file/:source/:id" element={<ProtectedRoute allowedRoles={['admin','training_manager','auditor','cadet']}><PersonalFileDetail /></ProtectedRoute>} />
                <Route path="/discussion" element={<Discussion />} />
                <Route path="/users" element={<ProtectedRoute allowedRoles={['admin']}><UserManagement /></ProtectedRoute>} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          </TooltipProvider>
        </DataProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
