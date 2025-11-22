import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { patientService } from '../../services/patientService'
import { FiFileText, FiCalendar, FiUser } from 'react-icons/fi'
import { toast } from 'react-hot-toast'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

const ConsultationList = () => {
  const { user } = useAuthStore()
  const [consultations, setConsultations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadConsultations()
  }, [user])

  const loadConsultations = async () => {
    try {
      setLoading(true)
      if (user?.role === 'patient' && user?.patient_info?.pid) {
        const data = await patientService.getConsultations(user.patient_info.pid)
        setConsultations(data.consultations || [])
      }
    } catch (error) {
      toast.error('Erreur lors du chargement')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes consultations</h1>
          <p className="mt-1 text-sm text-gray-500">
            Historique de vos consultations médicales
          </p>
        </div>
        {['doctor', 'nurse'].includes(user?.role) && (
          <Link to="/consultations/new" className="btn btn-primary">
            Nouvelle consultation
          </Link>
        )}
      </div>

      {consultations.length > 0 ? (
        <div className="grid gap-4">
          {consultations.map((consultation) => (
            <div key={consultation.id} className="card hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <FiFileText className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {consultation.reason}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <FiCalendar className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-500">
                        {format(
                          new Date(consultation.consultation_date),
                          'dd MMMM yyyy',
                          { locale: fr }
                        )}
                      </span>
                    </div>
                  </div>
                </div>
                <span className="badge badge-success">
                  {consultation.status === 'completed' ? 'Terminée' : 'En cours'}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div>
                  <span className="text-sm font-medium text-gray-700">
                    Diagnostic:{' '}
                  </span>
                  <span className="text-sm text-gray-600">
                    {consultation.diagnosis}
                  </span>
                </div>
                {consultation.doctor && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <FiUser className="h-4 w-4" />
                    Dr. {consultation.doctor.first_name}{' '}
                    {consultation.doctor.last_name}
                  </div>
                )}
              </div>

              {consultation.notes && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                  {consultation.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <FiFileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Aucune consultation
          </h3>
          <p className="text-sm text-gray-500">
            Vous n'avez pas encore de consultation enregistrée
          </p>
        </div>
      )}
    </div>
  )
}

export default ConsultationList