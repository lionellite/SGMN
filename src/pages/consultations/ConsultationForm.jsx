import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { consultationService } from '../../services/consultationService'
import { patientService } from '../../services/patientService'
import { FiSearch, FiUser } from 'react-icons/fi'
import { toast } from 'react-hot-toast'

const ConsultationForm = () => {
  const [searchPid, setSearchPid] = useState('')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [isSearching, setIsSearching] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm()

  const searchPatient = async () => {
    if (!searchPid.trim()) {
      toast.error('Veuillez entrer un PID')
      return
    }

    setIsSearching(true)
    try {
      const data = await patientService.getPatient(searchPid)
      setSelectedPatient(data.patient)
      toast.success('Patient trouvé')
    } catch (error) {
      toast.error('Patient non trouvé')
      setSelectedPatient(null)
    } finally {
      setIsSearching(false)
    }
  }

  const onSubmit = async (data) => {
    if (!selectedPatient) {
      toast.error('Veuillez sélectionner un patient')
      return
    }

    setIsLoading(true)
    try {
      const consultationData = {
        patient_pid: selectedPatient.pid,
        ...data,
      }

      await consultationService.createConsultation(consultationData)
      toast.success('Consultation créée avec succès')
      navigate(`/patients/${selectedPatient.pid}`)
    } catch (error) {
      toast.error('Erreur lors de la création')
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Nouvelle consultation</h1>
        <p className="mt-1 text-sm text-gray-500">
          Créer une nouvelle consultation pour un patient
        </p>
      </div>

      {/* Patient Search */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Rechercher un patient
        </h2>
        <div className="flex gap-4">
          <div className="flex-1">
            <input
              type="text"
              value={searchPid}
              onChange={(e) => setSearchPid(e.target.value)}
              placeholder="Entrer le PID du patient"
              className="input"
              onKeyPress={(e) => e.key === 'Enter' && searchPatient()}
            />
          </div>
          <button
            type="button"
            onClick={searchPatient}
            disabled={isSearching}
            className="btn btn-primary flex items-center gap-2"
          >
            <FiSearch className="h-4 w-4" />
            {isSearching ? 'Recherche...' : 'Rechercher'}
          </button>
        </div>

        {selectedPatient && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 bg-primary-100 rounded-full flex items-center justify-center">
                <FiUser className="h-6 w-6 text-primary-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">
                  {selectedPatient.user?.first_name} {selectedPatient.user?.last_name}
                </p>
                <p className="text-sm text-gray-600">PID: {selectedPatient.pid}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Consultation Form */}
      {selectedPatient && (
        <form onSubmit={handleSubmit(onSubmit)} className="card space-y-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Détails de la consultation
          </h2>

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Motif de consultation *
            </label>
            <input
              type="text"
              {...register('reason', { required: 'Motif requis' })}
              className="input"
              placeholder="Ex: Douleurs abdominales"
            />
            {errors.reason && (
              <p className="mt-1 text-sm text-red-600">{errors.reason.message}</p>
            )}
          </div>

          {/* Diagnosis */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Diagnostic *
            </label>
            <input
              type="text"
              {...register('diagnosis', { required: 'Diagnostic requis' })}
              className="input"
              placeholder="Ex: Gastro-entérite aiguë"
            />
            {errors.diagnosis && (
              <p className="mt-1 text-sm text-red-600">{errors.diagnosis.message}</p>
            )}
          </div>

          {/* Diagnosis Code */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Code diagnostic (ICD-11)
            </label>
            <input
              type="text"
              {...register('diagnosis_code')}
              className="input"
              placeholder="Ex: 1A00"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes cliniques
            </label>
            <textarea
              rows={4}
              {...register('notes')}
              className="input"
              placeholder="Observations et notes sur la consultation..."
            />
          </div>

          {/* Treatment Plan */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Plan de traitement
            </label>
            <textarea
              rows={3}
              {...register('treatment_plan')}
              className="input"
              placeholder="Traitement prescrit et recommandations..."
            />
          </div>

          {/* Vitals */}
          <div>
            <h3 className="text-base font-semibold text-gray-900 mb-3">
              Constantes vitales (optionnel)
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Poids (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  {...register('vitals.weight')}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Taille (cm)
                </label>
                <input
                  type="number"
                  {...register('vitals.height')}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  TA Systolique
                </label>
                <input
                  type="number"
                  {...register('vitals.blood_pressure_systolic')}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  TA Diastolique
                </label>
                <input
                  type="number"
                  {...register('vitals.blood_pressure_diastolic')}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fréquence cardiaque
                </label>
                <input
                  type="number"
                  {...register('vitals.heart_rate')}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Température (°C)
                </label>
                <input
                  type="number"
                  step="0.1"
                  {...register('vitals.temperature')}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  SpO2 (%)
                </label>
                <input
                  type="number"
                  {...register('vitals.spo2')}
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Follow-up Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date de suivi
            </label>
            <input
              type="date"
              {...register('follow_up_date')}
              className="input"
              min={new Date().toISOString().split('T')[0]}
            />
          </div>

          {/* Submit */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn btn-secondary flex-1"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary flex-1"
            >
              {isLoading ? 'Création...' : 'Créer la consultation'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default ConsultationForm