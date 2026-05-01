import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute, AdminProtectedRoute, GuestRoute } from './components/ProtectedRoute';

// User Pages
import HomePage from './pages/user/HomePage';
import AboutPage from './pages/user/AboutPage';
import ServicesPage from './pages/user/ServicesPage';
import BookPage from './pages/user/BookPage';
import MyAppointmentsPage from './pages/user/MyAppointmentsPage';
import UserProfilePage from './pages/user/ProfilePage';
import LoginPage from './pages/user/LoginPage';
import RegisterPage from './pages/user/RegisterPage';
import CompleteProfilePage from './pages/user/CompleteProfilePage';
import ForgotPasswordPage from './pages/user/ForgotPasswordPage';
import ResetPasswordPage from './pages/user/ResetPasswordPage';

// Admin Pages
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAppointments from './pages/admin/AdminAppointments';
import AdminPatients from './pages/admin/AdminPatients';
import AdminPatientDetail from './pages/admin/AdminPatientDetail';
import AdminBilling from './pages/admin/AdminBilling';
import AdminWaitingList from './pages/admin/AdminWaitingList';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminAccounts from './pages/admin/AdminAccounts';
import AdminProfile from './pages/admin/AdminProfile';
import AdminForgotPasswordPage from './pages/admin/AdminForgotPasswordPage';

// Layout
import TopNavbar from './components/TopNavbar';
import SideNavbar from './components/SideNavbar';

function UserLayout({ children }) {
  return (
    <div className="min-h-screen">
      <TopNavbar />
      <main className="pt-16">{children}</main>
    </div>
  );
}

function AdminLayout({ children }) {
  return (
    <div className="flex min-h-screen">
      <SideNavbar />
      <main className="flex-1 ml-64 p-8 overflow-auto min-h-screen bg-slate-950">
        {children}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid #334155' },
            success: { iconTheme: { primary: '#14b8a6', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <Routes>
          {/* User Auth */}
          <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/complete-profile" element={<CompleteProfilePage />} />

          {/* User Pages */}
          <Route path="/" element={<UserLayout><HomePage /></UserLayout>} />
          <Route path="/about" element={<UserLayout><AboutPage /></UserLayout>} />
          <Route path="/services" element={<UserLayout><ServicesPage /></UserLayout>} />
          <Route path="/book" element={
            <UserLayout>
              <ProtectedRoute><BookPage /></ProtectedRoute>
            </UserLayout>
          } />
          <Route path="/my-appointments" element={
            <UserLayout>
              <ProtectedRoute><MyAppointmentsPage /></ProtectedRoute>
            </UserLayout>
          } />
          <Route path="/profile" element={
            <UserLayout>
              <ProtectedRoute><UserProfilePage /></ProtectedRoute>
            </UserLayout>
          } />

          {/* Admin Auth */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/forgot-password" element={<AdminForgotPassword />} />

          {/* Admin Pages */}
          <Route path="/admin/dashboard" element={<AdminProtectedRoute><AdminLayout><AdminDashboard /></AdminLayout></AdminProtectedRoute>} />
          <Route path="/admin/appointments" element={<AdminProtectedRoute><AdminLayout><AdminAppointments /></AdminLayout></AdminProtectedRoute>} />
          <Route path="/admin/patients" element={<AdminProtectedRoute><AdminLayout><AdminPatients /></AdminLayout></AdminProtectedRoute>} />
          <Route path="/admin/patients/:id" element={<AdminProtectedRoute><AdminLayout><AdminPatientDetail /></AdminLayout></AdminProtectedRoute>} />
          <Route path="/admin/billing" element={<AdminProtectedRoute><AdminLayout><AdminBilling /></AdminLayout></AdminProtectedRoute>} />
          <Route path="/admin/waiting-list" element={<AdminProtectedRoute><AdminLayout><AdminWaitingList /></AdminLayout></AdminProtectedRoute>} />
          <Route path="/admin/notifications" element={<AdminProtectedRoute><AdminLayout><AdminNotifications /></AdminLayout></AdminProtectedRoute>} />
          <Route path="/admin/accounts" element={<AdminProtectedRoute><AdminLayout><AdminAccounts /></AdminLayout></AdminProtectedRoute>} />
          <Route path="/admin/profile" element={<AdminProtectedRoute><AdminLayout><AdminProfile /></AdminLayout></AdminProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}