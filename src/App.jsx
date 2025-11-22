import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'

// Layouts
import DashboardLayout from './layouts/DashboardLayout'
import AuthLayout from './layouts/AuthLayout'

// Pages
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/Dashboard'
import PatientList from './pages/patients/PatientList'
import PatientDetails from './pages/patients/PatientDetails'
import ConsultationForm from './pages/consultations/ConsultationForm'
import ConsultationList from './pages/consultations/ConsultationList'
import PrescriptionForm from './pages/prescriptions/PrescriptionForm'
import PrescriptionList from './pages/prescriptions/PrescriptionList'
import PharmacySearch from './pages/pharmacies/PharmacySearch'
import PharmacyManagement from './pages/pharmacies/PharmacyManagement'
import FeedbackForm from './pages/feedback/FeedbackForm'
import FeedbackList from './pages/feedback/FeedbackList'
import FeedbackManagement from './pages/feedback/FeedbackManagement'
import Profile from './pages/Profile'
import NotFound from './pages/NotFound'

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated } = useAuthStore()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

function App() {
  return (
    <Routes>
      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Dashboard Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="profile" element={<Profile />} />

        {/* Patients */}
        <Route
          path="patients"
          element={
            <ProtectedRoute allowedRoles={['doctor', 'nurse', 'admin', 'super_admin']}>
              <PatientList />
            </ProtectedRoute>
          }
        />
        <Route
          path="patients/:pid"
          element={
            <ProtectedRoute>
              <PatientDetails />
            </ProtectedRoute>
          }
        />

        {/* Consultations */}
        <Route
          path="consultations"
          element={
            <ProtectedRoute>
              <ConsultationList />
            </ProtectedRoute>
          }
        />
        <Route
          path="consultations/new"
          element={
            <ProtectedRoute allowedRoles={['doctor', 'nurse']}>
              <ConsultationForm />
            </ProtectedRoute>
          }
        />

        {/* Prescriptions */}
        <Route
          path="prescriptions"
          element={
            <ProtectedRoute>
              <PrescriptionList />
            </ProtectedRoute>
          }
        />
        <Route
          path="prescriptions/new"
          element={
            <ProtectedRoute allowedRoles={['doctor']}>
              <PrescriptionForm />
            </ProtectedRoute>
          }
        />

        {/* Pharmacies */}
        <Route path="pharmacies/search" element={<PharmacySearch />} />
        <Route
          path="pharmacies/manage"
          element={
            <ProtectedRoute allowedRoles={['pharmacist', 'admin']}>
              <PharmacyManagement />
            </ProtectedRoute>
          }
        />

        {/* Feedback */}
        <Route path="feedback/new" element={<FeedbackForm />} />
        <Route
          path="feedback"
          element={
            <ProtectedRoute>
              <FeedbackList />
            </ProtectedRoute>
          }
        />
        <Route
          path="feedback/manage"
          element={
            <ProtectedRoute allowedRoles={['admin', 'super_admin', 'quality_manager']}>
              <FeedbackManagement />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App