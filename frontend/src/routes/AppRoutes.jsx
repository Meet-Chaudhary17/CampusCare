import { lazy, Suspense, useLayoutEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

// Auth Route Guards

import RoleRoute from './RoleRoute';

// Layouts
import StudentLayout from '../components/layout/StudentLayout';
import StaffLayout from '../components/layout/StaffLayout';
import AdminLayout from '../components/layout/AdminLayout';

// Public Pages
import Home from '../pages/Home';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import VerifyOTP from '../pages/auth/VerifyOTP';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';
import Unauthorized from '../pages/Unauthorized';
import NotFound from '../pages/NotFound';

// Student Portal Pages
const StudentDashboard = lazy(() => import('../pages/student/Dashboard'));
const StudentCreateRequest = lazy(() => import('../pages/student/CreateRequest'));
const StudentMyRequests = lazy(() => import('../pages/student/MyRequests'));
const StudentComplaints = lazy(() => import('../pages/student/Complaints'));
const StudentFeedback = lazy(() => import('../pages/student/Feedback'));
const StudentNotifications = lazy(() => import('../pages/student/Notifications'));
const StudentProfile = lazy(() => import('../pages/student/Profile'));

// Staff Portal Pages
const StaffDashboard = lazy(() => import('../pages/staff/Dashboard'));
const StaffHistory = lazy(() => import('../pages/staff/History'));
const StaffFeedback = lazy(() => import('../pages/staff/Feedback'));
const StaffNotifications = lazy(() => import('../pages/staff/Notifications'));
const StaffProfile = lazy(() => import('../pages/staff/Profile'));

// Admin Portal Pages
const AdminDashboard = lazy(() => import('../pages/admin/Dashboard'));
const AdminStudents = lazy(() => import('../pages/admin/Students'));
const AdminStaff = lazy(() => import('../pages/admin/Staff'));
const AdminBlocks = lazy(() => import('../pages/admin/Blocks'));
const AdminServiceTypes = lazy(() => import('../pages/admin/ServiceTypes'));
const AdminRequests = lazy(() => import('../pages/admin/Requests'));
const AdminComplaints = lazy(() => import('../pages/admin/Complaints'));
const AdminFeedback = lazy(() => import('../pages/admin/Feedback'));

export default function AppRoutes() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    if (pathname === "/" && window.location.hash) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center" role="status">Loading CampusCare...</div>}>
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-otp" element={<VerifyOTP />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Student Portal Protected Guard */}
      <Route element={<RoleRoute allowedRoles={['STUDENT']} />}>
        <Route
          path="/student/*"
          element={
            <StudentLayout>
              <Routes>
                <Route path="dashboard" element={<StudentDashboard />} />
                <Route path="services" element={<StudentCreateRequest />} />
                <Route path="history" element={<StudentMyRequests />} />
                <Route path="complaints" element={<StudentComplaints />} />
                <Route path="feedback" element={<StudentFeedback />} />
                <Route path="notifications" element={<StudentNotifications />} />
                <Route path="profile" element={<StudentProfile />} />
                <Route path="*" element={<Navigate to="dashboard" replace />} />
              </Routes>
            </StudentLayout>
          }
        />
      </Route>

      {/* Staff Portal Protected Guard */}
      <Route element={<RoleRoute allowedRoles={['STAFF']} />}>
        <Route
          path="/staff/*"
          element={
            <StaffLayout>
              <Routes>
                <Route path="dashboard" element={<StaffDashboard />} />
                <Route path="history" element={<StaffHistory />} />
                <Route path="feedback" element={<StaffFeedback />} />
                <Route path="notifications" element={<StaffNotifications />} />
                <Route path="profile" element={<StaffProfile />} />
                <Route path="*" element={<Navigate to="dashboard" replace />} />
              </Routes>
            </StaffLayout>
          }
        />
      </Route>

      {/* Admin Portal Protected Guard */}
      <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
        <Route
          path="/admin/*"
          element={
            <AdminLayout>
              <Routes>
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="students" element={<AdminStudents />} />
                <Route path="staff" element={<AdminStaff />} />
                <Route path="blocks" element={<AdminBlocks />} />
                <Route path="service-types" element={<AdminServiceTypes />} />
                <Route path="requests" element={<AdminRequests />} />
                <Route path="complaints" element={<AdminComplaints />} />
                <Route path="feedback" element={<AdminFeedback />} />
                <Route path="*" element={<Navigate to="dashboard" replace />} />
              </Routes>
            </AdminLayout>
          }
        />
      </Route>

      {/* Catch-all 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
}