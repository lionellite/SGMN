import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { patientService } from '../../services/patientService'
import {
  FiUser,
  FiCalendar,
  FiFileText,
  FiClipboard,
  FiAlertCircle,
  FiActivity,
} from 'react-icons/fi'
import { toast } from 'react-hot-toast'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

const PatientDetails = () => {
  const { pid } = useParams()
  const [patient, setPatient] = useState(null)
  const [consultations, setConsultations] = useState([])
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    loadPatientData()
  }, [pid])

  const loadPatientData = async () => {
    try {
      setLoading(true)
      const [patientData, consultationsData, prescriptionsData] = await Promise.all([
        patientService.getPatient(pid),
        patientService.getConsultations(pid),
        patientService.getPrescriptions(pid),
      ])

      setPatient(patientData.patient)
      setConsultations(consultationsData.consultations || [])
      setPrescriptions(prescriptionsData.prescriptions || [])
    } catch (error) {
      toast.error('Erreur lors du chargement des données')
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

  if (!patient) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900">Patient non trouvé</h3>
        <Link to="/patients" className="mt-4 btn btn-primary inline-block">
          Retour à la liste
        </Link>
      </div>
    )
  }

  const tabs = [
    { id: 'overview', label: 'Vue d\'ensemble', icon: FiUser },
    { id: 'consultations', label: 'Consultations', icon: FiFileText },
    { id: 'prescriptions', label: 'Ordonnances', icon: FiClipboard },
    { id: 'allergies', label: 'Allergies', icon: FiAlertCircle },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 bg-primary-100 rounded-full flex items-center justify-center">
            {patient.photo_url ? (
              <img
                src={patient.photo_url}
                alt=""
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : (
              <FiUser className="h-10 w-10 text-primary-600" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {patient.user?.first_name} {patient.user?.last_name}
            </h1>
            <p className="text-sm text-gray-500 mt-1">PID: {patient.pid}</p>
            <div className="flex items-center gap-4 mt-2">
              {patient.blood_group && (
                <span className="badge badge-danger">{patient.blood_group}</span>
              )}
              {patient.gender && (
                <span className="text-sm text-gray-600">
                  {patient.gender === 'male' && 'Masculin'}
                  {patient.gender === 'female' && 'Féminin'}
                  {patient.gender === 'other' && 'Autre'}
                </span>
              )}
              {patient.date_of_birth && (
                <span className="text-sm text-gray-600">
                  {new Date().getFullYear() -
                    new Date(patient.date_of_birth).getFullYear()}{' '}
                  ans
                </span>
              )}
            </div>
          </div>
        </div>
        <Link to="/consultations/new" className="btn btn-primary">
          Nouvelle consultation
        </Link>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-5 w-5" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Informations personnelles */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Informations personnelles
              </h3>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Email</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {patient.user?.email || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Téléphone</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {patient.user?.phone || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Date de naissance</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {patient.date_of_birth
                      ? format(new Date(patient.date_of_birth), 'dd MMMM yyyy', {
                          locale: fr,
                        })
                      : '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Adresse</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {patient.address || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Contact d'urgence</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {patient.emergency_contact || '-'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Antécédents médicaux */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Antécédents médicaux
              </h3>
              <div className="prose prose-sm max-w-none">
                <p className="text-sm text-gray-700">
                  {patient.medical_history || 'Aucun antécédent médical enregistré.'}
                </p>
              </div>
            </div>

            {/* Statistiques */}
            <div className="card lg:col-span-2">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistiques</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2">
                    <FiFileText className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium text-blue-900">
                      Consultations
                    </span>
                  </div>
                  <p className="mt-2 text-3xl font-bold text-blue-900">
                    {consultations.length}
                  </p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2">
                    <FiClipboard className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium text-green-900">
                      Ordonnances
                    </span>
                  </div>
                  <p className="mt-2 text-3xl font-bold text-green-900">
                    {prescriptions.length}
                  </p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2">
                    <FiAlertCircle className="h-5 w-5 text-red-600" />
                    <span className="text-sm font-medium text-red-900">Allergies</span>
                  </div>
                  <p className="mt-2 text-3xl font-bold text-red-900">
                    {patient.allergies?.length || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'consultations' && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Historique des consultations
              </h3>
              <Link to="/consultations/new" className="btn btn-primary">
                Nouvelle consultation
              </Link>
            </div>
            {consultations.length > 0 ? (
              <div className="space-y-4">
                {consultations.map((consultation) => (
                  <div
                    key={consultation.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <FiCalendar className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            {format(
                              new Date(consultation.consultation_date),
                              'dd MMMM yyyy',
                              { locale: fr }
                            )}
                          </span>
                        </div>
                        <h4 className="font-medium text-gray-900 mb-1">
                          {consultation.reason}
                        </h4>
                        <p className="text-sm text-gray-600 mb-2">
                          Diagnostic: {consultation.diagnosis}
                        </p>
                        <p className="text-xs text-gray-500">
                          Par Dr. {consultation.doctor?.first_name}{' '}
                          {consultation.doctor?.last_name}
                        </p>
                      </div>
                      <span
                        className={`badge ${
                          consultation.status === 'completed'
                            ? 'badge-success'
                            : 'badge-warning'
                        }`}
                      >
                        {consultation.status === 'completed' ? 'Terminée' : 'En cours'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">
                Aucune consultation enregistrée
              </p>
            )}
          </div>
        )}

        {activeTab === 'prescriptions' && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Ordonnances</h3>
            </div>
            {prescriptions.length > 0 ? (
              <div className="space-y-4">
                {prescriptions.map((prescription) => (
                  <div
                    key={prescription.id}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <FiCalendar className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            {format(new Date(prescription.created_at), 'dd MMMM yyyy', {
                              locale: fr,
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">
                          Par Dr. {prescription.doctor?.first_name}{' '}
                          {prescription.doctor?.last_name}
                        </p>
                      </div>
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

                    {prescription.medications && prescription.medications.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-700">Médicaments:</p>
                        <ul className="space-y-1">
                          {prescription.medications.map((med, index) => (
                            <li key={index} className="text-sm text-gray-600 pl-4">
                              • {med.medication_name} - {med.dosage} ({med.frequency})
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-3 flex gap-2">
                      <Link
                        to={`/prescriptions/${prescription.id}`}
                        className="text-sm text-primary-600 hover:text-primary-700"
                      >
                        Voir détails
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">
                Aucune ordonnance enregistrée
              </p>
            )}
          </div>
        )}

        {activeTab === 'allergies' && (
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Allergies</h3>
            {patient.allergies && patient.allergies.length > 0 ? (
              <div className="space-y-3">
                {patient.allergies.map((allergy) => (
                  <div
                    key={allergy.id}
                    className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg"
                  >
                    <FiAlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-medium text-red-900">{allergy.allergen}</p>
                      {allergy.reaction && (
                        <p className="text-sm text-red-700 mt-1">
                          Réaction: {allergy.reaction}
                        </p>
                      )}
                      <span
                        className={`inline-block mt-2 text-xs px-2 py-1 rounded ${
                          allergy.severity === 'severe'
                            ? 'bg-red-200 text-red-800'
                            : allergy.severity === 'moderate'
                            ? 'bg-yellow-200 text-yellow-800'
                            : 'bg-green-200 text-green-800'
                        }`}
                      >
                        {allergy.severity === 'severe' && 'Sévère'}
                        {allergy.severity === 'moderate' && 'Modérée'}
                        {allergy.severity === 'mild' && 'Légère'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">
                Aucune allergie enregistrée
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default PatientDetails