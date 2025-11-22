import { useEffect, useState } from 'react'
import { feedbackService } from '../../services/feedbackService'
import { FiMessageSquare, FiStar, FiClock, FiSend } from 'react-icons/fi'
import { toast } from 'react-hot-toast'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { useForm } from 'react-hook-form'

const FeedbackManagement = () => {
  const [feedbackList, setFeedbackList] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedFeedback, setSelectedFeedback] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm()

  useEffect(() => {
    loadData()
  }, [statusFilter])

  const loadData = async () => {
    try {
      setLoading(true)
      const [feedbackData, statsData] = await Promise.all([
        feedbackService.getAllFeedback({ status: statusFilter }),
        feedbackService.getStats(),
      ])
      setFeedbackList(feedbackData.feedback || [])
      setStats(statsData)
    } catch (error) {
      toast.error('Erreur lors du chargement')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const onSubmitResponse = async (data) => {
    if (!selectedFeedback) return

    try {
      await feedbackService.respondToFeedback(selectedFeedback.id, data)
      toast.success('Réponse envoyée avec succès')
      setSelectedFeedback(null)
      reset()
      loadData()
    } catch (error) {
      toast.error('Erreur lors de l\'envoi')
      console.error(error)
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="badge badge-warning">En attente</span>
      case 'in_progress':
        return <span className="badge badge-info">En cours</span>
      case 'resolved':
        return <span className="badge badge-success">Résolu</span>
      default:
        return <span className="badge">{status}</span>
    }
  }

  const getIncidentTypeLabel = (type) => {
    const types = {
      wait_time: 'Temps d\'attente',
      staff_behavior: 'Comportement du personnel',
      treatment_quality: 'Qualité du traitement',
      cleanliness: 'Propreté',
      equipment: 'Équipement',
      medication_error: 'Erreur médicamenteuse',
      communication: 'Communication',
      other: 'Autre',
    }
    return types[type] || type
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Gestion des feedbacks</h1>
        <p className="mt-1 text-sm text-gray-500">
          Gérer et répondre aux retours des patients
        </p>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="p-3 rounded-full bg-blue-100">
                <FiMessageSquare className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">En attente</p>
                <p className="mt-2 text-3xl font-bold text-yellow-600">
                  {stats.by_status?.pending || 0}
                </p>
              </div>
              <div className="p-3 rounded-full bg-yellow-100">
                <FiClock className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Note moyenne</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">
                  {stats.average_rating || 0}/5
                </p>
              </div>
              <div className="p-3 rounded-full bg-yellow-100">
                <FiStar className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Temps moyen</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">
                  {Math.round(stats.average_resolution_time_hours || 0)}h
                </p>
              </div>
              <div className="p-3 rounded-full bg-green-100">
                <FiClock className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700">Filtrer par statut:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input max-w-xs"
          >
            <option value="">Tous</option>
            <option value="pending">En attente</option>
            <option value="in_progress">En cours</option>
            <option value="resolved">Résolu</option>
          </select>
        </div>
      </div>

      {/* Feedback List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Feedbacks ({feedbackList.length})
          </h2>

          {feedbackList.length > 0 ? (
            feedbackList.map((feedback) => (
              <div
                key={feedback.id}
                onClick={() => setSelectedFeedback(feedback)}
                className={`card cursor-pointer transition-all ${
                  selectedFeedback?.id === feedback.id
                    ? 'ring-2 ring-primary-500'
                    : 'hover:shadow-lg'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {getIncidentTypeLabel(feedback.incident_type)}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <FiClock className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-500">
                        {format(new Date(feedback.submitted_at), 'dd MMM yyyy', {
                          locale: fr,
                        })}
                      </span>
                    </div>
                  </div>
                  {getStatusBadge(feedback.status)}
                </div>

                <div className="flex items-center gap-1 mb-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <FiStar
                      key={star}
                      className={`h-4 w-4 ${
                        star <= feedback.rating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>

                <p className="text-sm text-gray-600 line-clamp-2">
                  {feedback.description}
                </p>

                {feedback.facility && (
                  <p className="text-xs text-gray-500 mt-2">
                    Établissement: {feedback.facility.name}
                  </p>
                )}
              </div>
            ))
          ) : (
            <div className="card text-center py-12">
              <FiMessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Aucun feedback trouvé</p>
            </div>
          )}
        </div>

        {/* Response Form */}
        <div>
          {selectedFeedback ? (
            <div className="card sticky top-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Détails et réponse
              </h2>

              {/* Feedback Details */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-gray-900">
                    {getIncidentTypeLabel(selectedFeedback.incident_type)}
                  </h3>
                  {getStatusBadge(selectedFeedback.status)}
                </div>

                <div className="flex items-center gap-1 mb-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <FiStar
                      key={star}
                      className={`h-4 w-4 ${
                        star <= selectedFeedback.rating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>

                <p className="text-sm text-gray-700 mb-3">
                  {selectedFeedback.description}
                </p>

                <div className="text-xs text-gray-500 space-y-1">
                  <p>Ticket #{selectedFeedback.id}</p>
                  <p>
                    Date visite:{' '}
                    {format(new Date(selectedFeedback.visit_date), 'dd/MM/yyyy')}
                  </p>
                  {selectedFeedback.is_anonymous && (
                    <p className="text-purple-600">• Feedback anonyme</p>
                  )}
                </div>
              </div>

              {/* Existing Responses */}
              {selectedFeedback.responses &&
                selectedFeedback.responses.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">
                      Réponses précédentes
                    </h4>
                    <div className="space-y-3">
                      {selectedFeedback.responses.map((response, index) => (
                        <div key={index} className="p-3 bg-blue-50 rounded-lg">
                          <p className="text-sm text-gray-700">{response.response_text}</p>
                          {response.action_taken && (
                            <p className="text-xs text-gray-600 mt-2">
                              Action: {response.action_taken}
                            </p>
                          )}
                          <p className="text-xs text-gray-500 mt-2">
                            Par {response.responder?.first_name}{' '}
                            {response.responder?.last_name} •{' '}
                            {format(new Date(response.responded_at), 'dd/MM/yyyy')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Response Form */}
              {selectedFeedback.status !== 'resolved' && (
                <form onSubmit={handleSubmit(onSubmitResponse)} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Réponse *
                    </label>
                    <textarea
                      rows={4}
                      {...register('response', {
                        required: 'Réponse requise',
                        minLength: { value: 10, message: 'Minimum 10 caractères' },
                      })}
                      className="input"
                      placeholder="Votre réponse au patient..."
                    />
                    {errors.response && (
                      <p className="mt-1 text-sm text-red-600">
                        {errors.response.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Action prise
                    </label>
                    <input
                      type="text"
                      {...register('action_taken')}
                      className="input"
                      placeholder="Décrivez l'action corrective..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nouveau statut
                    </label>
                    <select {...register('status')} className="input">
                      <option value="in_progress">En cours</option>
                      <option value="resolved">Résolu</option>
                    </select>
                  </div>

                  <button type="submit" className="btn btn-primary w-full">
                    <FiSend className="h-4 w-4 inline mr-2" />
                    Envoyer la réponse
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="card text-center py-12 sticky top-6">
              <FiMessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">
                Sélectionnez un feedback pour voir les détails et répondre
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default FeedbackManagement