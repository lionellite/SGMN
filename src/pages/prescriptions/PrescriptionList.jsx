import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { patientService } from '../../services/patientService'
import { FiClipboard, FiCalendar, FiDownload } from 'react-icons/fi'
import { toast } from 'react-hot-toast'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { QRCodeSVG } from 'qrcode.react'

const PrescriptionList = () => {
  const { user } = useAuthStore()
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadPrescriptions()
  }, [user])

  const loadPrescriptions = async () => {
    try {
      setLoading(true)
      if (user?.role === 'patient' && user?.patient_info?.pid) {
        const data = await patientService.getPrescriptions(user.patient_info.pid)
        setPrescriptions(data.prescriptions || [])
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
          <h1 className="text-2xl font-bold text-gray-900">Mes ordonnances</h1>
          <p className="mt-1 text-sm text-gray-500">
            Vos prescriptions médicales
          </p>
        </div>
        {user?.role === 'doctor' && (
          <Link to="/prescriptions/new" className="btn btn-primary">
            Nouvelle ordonnance
          </Link>
        )}
      </div>

      {prescriptions.length > 0 ? (
        <div className="grid gap-4">
          {prescriptions.map((prescription) => (
            <div key={prescription.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3 flex-1">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <FiClipboard className="h-5 w-5 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <FiCalendar className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-500">
                        {format(new Date(prescription.created_at), 'dd MMMM yyyy', {
                          locale: fr,
                        })}
                      </span>
                    </div>
                    {prescription.doctor && (
                      <p className="text-sm text-gray-600">
                        Par Dr. {prescription.doctor.first_name}{' '}
                        {prescription.doctor.last_name}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`badge ${
                      prescription.status === 'active'
                        ? 'badge-success'
                        : prescription.status === 'delivered'
                        ? 'badge-info'
                        : 'badge-warning'
                    }`}
                  >
                    {prescription.status === 'active' && 'Active'}
                    {prescription.status === 'delivered' && 'Délivrée'}
                    {prescription.status === 'expired' && 'Expirée'}
                  </span>
                </div>
              </div>

              {/* Medications */}
              {prescription.medications && prescription.medications.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">
                    Médicaments prescrits:
                  </h4>
                  <ul className="space-y-2">
                    {prescription.medications.map((med, index) => (
                      <li key={index} className="text-sm text-gray-600 pl-4">
                        • <strong>{med.medication_name}</strong> - {med.dosage},{' '}
                        {med.frequency}, pendant {med.duration} {med.duration_unit}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* QR Code */}
              {prescription.qr_code && prescription.status === 'active' && (
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                  <div className="bg-white p-2 rounded">
                    <QRCodeSVG value={prescription.prescription_code} size={80} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      Code de vérification
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Présentez ce QR code en pharmacie
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Valide jusqu'au:{' '}
                      {format(new Date(prescription.valid_until), 'dd/MM/yyyy')}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <button className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
                  <FiDownload className="h-4 w-4" />
                  Télécharger PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <FiClipboard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Aucune ordonnance
          </h3>
          <p className="text-sm text-gray-500">
            Vous n'avez pas encore d'ordonnance enregistrée
          </p>
        </div>
      )}
    </div>
  )
}

export default PrescriptionList