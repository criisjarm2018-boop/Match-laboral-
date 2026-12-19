import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { MatchNotificationProvider } from './contexts/MatchNotificationContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { EmployerJobsPage } from './pages/EmployerJobsPage';
import { EmployerProfilePage } from './pages/EmployerProfilePage';
import { HomePage } from './pages/HomePage';
import { JobDetailPage } from './pages/JobDetailPage';
import { JobsPage } from './pages/JobsPage';
import { MatchesPage } from './pages/MatchesPage';
import { WorkerProfilePage } from './pages/WorkerProfilePage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <MatchNotificationProvider>
          <div className="flex min-h-screen flex-col bg-white text-navy">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/vacantes" element={<JobsPage />} />
                <Route path="/vacantes/:jobId" element={<JobDetailPage />} />
                <Route path="/acceso" element={<AuthPage />} />
                <Route
                  path="/panel"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/perfil"
                  element={
                    <ProtectedRoute allowedRoles={['worker']}>
                      <WorkerProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/empresa"
                  element={
                    <ProtectedRoute allowedRoles={['employer']}>
                      <EmployerProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/mis-vacantes"
                  element={
                    <ProtectedRoute allowedRoles={['employer']}>
                      <EmployerJobsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/descubrir"
                  element={
                    <ProtectedRoute allowedRoles={['worker', 'employer']}>
                      <DiscoverPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/matches"
                  element={
                    <ProtectedRoute>
                      <MatchesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/matches/:matchId"
                  element={
                    <ProtectedRoute>
                      <MatchesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </MatchNotificationProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
