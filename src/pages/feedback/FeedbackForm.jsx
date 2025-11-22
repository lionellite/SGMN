import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { feedbackService } from '../../services/feedbackService'
import { FiStar } from 'react-icons/fi'
import { toast } from 'react-hot-toast'

const FeedbackForm = () => {
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm()

  const onSubmit = async (data) => {
    if (rating === 0) {
      toast.error('Veuillez attribuer une note')
      return
    }

    setIsLoading(true)
    try {
      const feedbackData = {
        ...data,
        rating,
        facility_id: 1, // TODO: Permettre la sélection de l'établissement
      }

      const result = await feedbackService.createFeedback(feedbackData)

      if (result.message) {
        toast.success('Feedback soumis avec succès!')
        navigate('/feedback')
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erreur lors de la soumission')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Donner un feedback</h1>
        <p className="mt-1 text-sm text-gray-500">
          Partagez votre expérience sur la qualité de prise en charge
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-6">
        {/* Visit Date */}
        <div>
          <label htmlFor="visit_date" className="block text-sm font-medium text-gray-700 mb-1">
            Date de la visite *
          </label>
          <input
            id="visit_date"
            type="date"
            {...register('visit_date', { required: 'Date requise' })}
            className="input"
            max={new Date().toISOString().split('T')[0]}
          />
          {errors.visit_date && (
            <p className="mt-1 text-sm text-red-600">{errors.visit_date.message}</p>
          )}
        </div>

        {/* Incident Type */}
        <div>
          <label htmlFor="incident_type" className="block text-sm font-medium text-gray-700 mb-1">
            Type d'incident *
          </label>
          <select
            id="incident_type"
            {...register('incident_type', { required: 'Type requis' })}
            className="input"
          >
            <option value="">Sélectionner</option>
            <option value="wait_time">Temps d'attente excessif</option>
            <option value="staff_behavior">Comportement du personnel</option>
            <option value="treatment_quality">Qualité du traitement</option>
            <option value="cleanliness">Propreté</option>
            <option value="equipment">Équipement défaillant</option>
            <option value="medication_error">Erreur médicamenteuse</option>
            <option value="communication">Problème de communication</option>
            <option value="other">Autre</option>
          </select>
          {errors.incident_type && (
            <p className="mt-1 text-sm text-red-600">{errors.incident_type.message}</p>
          )}
        </div>

        {/* Rating */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Note globale *
          </label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="focus:outline-none transition-transform hover:scale-110"
              >
                <FiStar
                  className={`h-8 w-8 ${
                    star <= (hoverRating || rating)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-gray-300'
                  }`}
                />
              </button>
            ))}
            {rating > 0 && (
              <span className="ml-2 text-sm text-gray-600">
                {rating === 1 && 'Très insatisfait'}
                {rating === 2 && 'Insatisfait'}
                {rating === 3 && 'Neutre'}
                {rating === 4 && 'Satisfait'}
                {rating === 5 && 'Très satisfait'}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
            Description détaillée *
          </label>
          <textarea
            id="description"
            rows={6}
            {...register('description', {
              required: 'Description requise',
              minLength: { value: 20, message: 'Minimum 20 caractères' },
            })}
            className="input"
            placeholder="Décrivez en détail votre expérience et les problèmes rencontrés..."
          />
          {errors.description && (
            <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
          )}
        </div>

        {/* Anonymous */}
        <div className="flex items-center gap-2">
          <input
            id="is_anonymous"
            type="checkbox"
            {...register('is_anonymous')}
            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
          />
          <label htmlFor="is_anonymous" className="text-sm text-gray-700">
            Soumettre ce feedback de manière anonyme
          </label>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> Votre feedback sera traité dans un délai de 72 heures
            maximum. Vous recevrez une notification lorsqu'une réponse sera disponible.
          </p>
        </div>

        {/* Submit */}
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="btn btn-secondary flex-1"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary flex-1"
          >
            {isLoading ? 'Envoi...' : 'Soumettre le feedback'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default FeedbackForm