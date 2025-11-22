import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import {
  FiUsers,
  FiFileText,
  FiClipboard,
  FiMessageSquare,
  FiCalendar,
  FiActivity,
} from 'react-icons/fi'
import { patientService } from '../services/patientService'
import { consultationService } from '../services/consultationService'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
)

const Dashboard = () => {
  const { user } = useAuthStore()
  const [stats, setStats] = useState(null)
  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [user])

  const loadDashboardData = async () => {
    try {
      setLoading(true)

      if (user?.role === 'patient') {
        // Load patient data
        const patientData = user?.patient_info
        if (patientData?.pid) {
          const [consultationsData, prescriptionsData, remindersData] = await Promise.all([
            patientService.getConsultations(patientData.pid),
            patientService.getPrescriptions(patientData.pid),
            patientService.getReminders(patientData.pid),
          ])

          setStats({
            consultations: consultationsData.total || 0,
            prescriptions: prescriptionsData.total || 0,
            reminders: remindersData.total || 0,
          })

          setReminders(remindersData.reminders || [])
        }
      } else if (['doctor', 'nurse', 'admin', 'super_admin'].includes(user?.role)) {
        // Load medical staff data
        const consultationStats = await consultationService.getStats()
        setStats(consultationStats)
      }
    } catch (error) {
      console.error('Error loading dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const StatCard = ({ title, value, icon: Icon, color, to }) => (
    <Link
      to={to}
      className="card hover:shadow-lg transition-shadow cursor-pointer"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-full ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </Link>
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="mt-1 text-sm text-gray-500">
          Vue d'ensemble de votre activité
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {user?.role === 'patient' ? (
          <>
            <StatCard
              title="Consultations"
              value={stats?.consultations || 0}
              icon={FiFileText}
              color="bg-blue-500"
              to="/consultations"
            />
            <StatCard
              title="Ordonnances"
              value={stats?.prescriptions || 0}
              icon={FiClipboard}
              color="bg-green-500"
              to="/prescriptions"
            />
            <StatCard
              title="Rappels"
              value={stats?.reminders || 0}
              icon={FiCalendar}
              color="bg-yellow-500"
              to="#"
            />
            <StatCard
              title="Feedback envoyés"
              value="0"
              icon={FiMessageSquare}
              color="bg-purple-500"
              to="/feedback"
            />
          </>
        ) : (
          <>
            <StatCard
              title="Total Consultations"
              value={stats?.total_consultations || 0}
              icon={FiFileText}
              color="bg-blue-500"
              to="/consultations"
            />
            <StatCard
              title="Patients"
              value="0"
              icon={FiUsers}
              color="bg-green-500"
              to="/patients"
            />
            <StatCard
              title="Ce mois"
              value={Object.values(stats?.monthly_consultations || {}).pop() || 0}
              icon={FiActivity}
              color="bg-yellow-500"
              to="/consultations"
            />
            <StatCard
              title="Feedback reçus"
              value="0"
              icon={FiMessageSquare}
              color="bg-purple-500"
              to="/feedback/manage"
            />
          </>
        )}
      </div>

      {/* Patient specific sections */}
      {user?.role === 'patient' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Upcoming Reminders */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Rappels à venir
            </h2>
            {reminders.length > 0 ? (
              <div className="space-y-3">
                {reminders.slice(0, 5).map((reminder) => (
                  <div
                    key={reminder.id}
                    className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg"
                  >
                    <FiCalendar className="h-5 w-5 text-primary-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">
                        {reminder.reminder_type === 'appointment' && 'Rendez-vous'}
                        {reminder.reminder_type === 'medication' && 'Médicament'}
                        {reminder.reminder_type === 'vaccination' && 'Vaccination'}
                      </p>
                      <p className="text-sm text-gray-600">
                        {new Date(reminder.scheduled_date).toLocaleDateString('fr-FR')}
                      </p>
                      {reminder.medication_name && (
                        <p className="text-sm text-gray-500">{reminder.medication_name}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">
                Aucun rappel à venir
              </p>
            )}
          </div>

          {/* Quick Actions */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Actions rapides
            </h2>
            <div className="space-y-3">
              <Link
                to="/pharmacies/search"
                className="flex items-center gap-3 p-3 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors"
              >
                <FiClipboard className="h-5 w-5 text-primary-600" />
                <span className="font-medium text-primary-900">
                  Rechercher une pharmacie
                </span>
              </Link>
              <Link
                to="/feedback/new"
                className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
              >
                <FiMessageSquare className="h-5 w-5 text-purple-600" />
                <span className="font-medium text-purple-900">
                  Donner un feedback
                </span>
              </Link>
              <Link
                to={`/patients/${user?.patient_info?.pid}`}
                className="flex items-center gap-3 p-3 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
              >
                <FiFileText className="h-5 w-5 text-green-600" />
                <span className="font-medium text-green-900">
                  Voir mon dossier médical
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Medical staff charts */}
      {['doctor', 'nurse', 'admin', 'super_admin'].includes(user?.role) && stats?.monthly_consultations && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Consultations mensuelles
          </h2>
          <Line
            data={{
              labels: Object.keys(stats.monthly_consultations),
              datasets: [
                {
                  label: 'Consultations',
                  data: Object.values(stats.monthly_consultations),
                  borderColor: 'rgb(14, 165, 233)',
                  backgroundColor: 'rgba(14, 165, 233, 0.1)',
                  tension: 0.4,
                },
              ],
            }}
            options={{
              responsive: true,
              plugins: {
                legend: {
                  display: false,
                },
              },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    precision: 0,
                  },
                },
              },
            }}
          />
        </div>
      )}
    </div>
  )
}

export default Dashboard