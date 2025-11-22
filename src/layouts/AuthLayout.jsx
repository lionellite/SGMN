import { Outlet, Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

const AuthLayout = () => {
  const { isAuthenticated } = useAuthStore()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-500 to-secondary-600 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">SGMN-Édu</h1>
          <p className="text-primary-100">
            Système de Gestion Médicale Numérique Éducatif
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-xl p-8">
          <Outlet />
        </div>
        <p className="mt-4 text-center text-sm text-white">
          © 2025 SGMN-Édu - Projet de Licence
        </p>
      </div>
    </div>
  )
}

export default AuthLayout