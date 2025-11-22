import { useState } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import {
  FiHome,
  FiUsers,
  FiFileText,
  FiClipboard,
  FiMapPin,
  FiMessageSquare,
  FiUser,
  FiLogOut,
  FiMenu,
  FiX,
} from 'react-icons/fi'
import { toast } from 'react-hot-toast'

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = async () => {
    await logout()
    toast.success('Déconnexion réussie')
    navigate('/login')
  }

  const navigation = [
    {
      name: 'Tableau de bord',
      href: '/dashboard',
      icon: FiHome,
      roles: ['patient', 'doctor', 'nurse', 'pharmacist', 'admin', 'super_admin'],
    },
    {
      name: 'Patients',
      href: '/patients',
      icon: FiUsers,
      roles: ['doctor', 'nurse', 'admin', 'super_admin'],
    },
    {
      name: 'Consultations',
      href: '/consultations',
      icon: FiFileText,
      roles: ['patient', 'doctor', 'nurse'],
    },
    {
      name: 'Ordonnances',
      href: '/prescriptions',
      icon: FiClipboard,
      roles: ['patient', 'doctor', 'pharmacist'],
    },
    {
      name: 'Pharmacies',
      href: '/pharmacies/search',
      icon: FiMapPin,
      roles: ['patient', 'doctor', 'nurse'],
    },
    {
      name: 'Gestion Pharmacie',
      href: '/pharmacies/manage',
      icon: FiMapPin,
      roles: ['pharmacist', 'admin'],
    },
    {
      name: 'Feedback',
      href: '/feedback',
      icon: FiMessageSquare,
      roles: ['patient', 'doctor', 'nurse'],
    },
    {
      name: 'Gestion Feedback',
      href: '/feedback/manage',
      icon: FiMessageSquare,
      roles: ['admin', 'super_admin', 'quality_manager'],
    },
  ]

  const filteredNavigation = navigation.filter((item) =>
    item.roles.includes(user?.role)
  )

  const isActive = (href) => {
    return location.pathname === href || location.pathname.startsWith(href + '/')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          sidebarOpen ? 'block' : 'hidden'
        }`}
      >
        <div
          className="fixed inset-0 bg-gray-600 bg-opacity-75"
          onClick={() => setSidebarOpen(false)}
        />
        <div className="fixed inset-y-0 left-0 flex w-64 flex-col bg-white">
          <div className="flex h-16 items-center justify-between px-6">
            <span className="text-xl font-bold text-primary-600">SGMN-Édu</span>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              <FiX className="h-6 w-6" />
            </button>
          </div>
          <nav className="flex-1 space-y-1 px-4 py-4">
            {filteredNavigation.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive(item.href)
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex flex-col flex-grow bg-white border-r border-gray-200">
          <div className="flex h-16 items-center px-6 border-b border-gray-200">
            <span className="text-xl font-bold text-primary-600">SGMN-Édu</span>
          </div>
          <nav className="flex-1 space-y-1 px-4 py-4">
            {filteredNavigation.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive(item.href)
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex h-16 flex-shrink-0 bg-white shadow">
          <button
            type="button"
            className="px-4 text-gray-500 focus:outline-none lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <FiMenu className="h-6 w-6" />
          </button>

          <div className="flex flex-1 justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex flex-1 items-center">
              <h1 className="text-lg font-semibold text-gray-900">
                Bienvenue, {user?.first_name} {user?.last_name}
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                {user?.role === 'doctor' && 'Médecin'}
                {user?.role === 'nurse' && 'Infirmier(ère)'}
                {user?.role === 'pharmacist' && 'Pharmacien(ne)'}
                {user?.role === 'patient' && 'Patient'}
                {user?.role === 'admin' && 'Administrateur'}
              </span>

              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <FiUser className="h-5 w-5" />
                Profil
              </Link>

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <FiLogOut className="h-5 w-5" />
                Déconnexion
              </button>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="py-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout