import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { feedbackService } from '../../services/feedbackService'
import { FiMessageSquare, FiStar, FiClock, FiCheckCircle } from 'react-icons/fi'
import { toast } from 'react-hot-toast'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

const FeedbackList = () => {
  const [feedbackList, setFeedbackList] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadFeedback()
  }, [])

  const loadFeedback = async () => {
    try {
      setLoading(true)
      const data = await feedbackService.getMyFeedback()
      setFeedbackList(data.feedback)
    } catch (error) {
      toast.error('Erreur lors du chargement')
      console.error(error)
    } finally {
      setLoading(false)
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
      wait_time: "Temps d'attente",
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes feedbacks</h1>
          <p className="mt-1 text-sm text-gray-500">
            Historique de vos retours et leur traitement
          </p>
        </div>
        <Link to="/feedback/new" className="btn btn-primary">
          Nouveau feedback
        </Link>
      </div>

      {feedbackList.length > 0 ? (
        <div className="space-y-4">
          {feedbackList.map((feedback) => (
            <div key={feedback.id} className="card hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-primary-100 rounded-lg">
                    <FiMessageSquare className="h-5 w-5 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {getIncidentTypeLabel(feedback.incident_type)}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <FiClock className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-500">
                        {format(new Date(feedback.submitted_at), 'dd MMMM yyyy', {
                          locale: fr,
                        })}
                      </span>
                      <span className="text-sm text-gray-400">•</span>
                      <span className="text-sm text-gray-500">
                        Visite du{' '}
                        {format(new Date(feedback.visit_date), 'dd/MM/yyyy')}
                      </span>
                    </div>
                  </div>
                </div>
                {getStatusBadge(feedback.status)}
              </div>

              {/* Rating */}
              <div className="flex items-center gap-1 mb-3">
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
                <span className="ml-2 text-sm text-gray-600">
                  {feedback.rating}/5
                </span>
              </div>

              {/* Description */}
              <p className="text-sm text-gray-700 mb-4 line-clamp-2">
                {feedback.description}
              </p>

              {/* Responses */}
              {feedback.responses && feedback.responses.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-start gap-2">
                    <FiCheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        Réponse de l'équipe qualité
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        {feedback.responses[0].response_text}
                      </p>
                      {feedback.responses[0].action_taken && (
                        <p className="text-xs text-gray-500 mt-2">
                          Action prise: {feedback.responses[0].action_taken}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Ticket ID */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  Ticket #{feedback.id}
                  {feedback.is_anonymous && (
                    <span className="ml-2 text-purple-600">• Anonyme</span>
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <FiMessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Aucun feedback
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            Vous n'avez pas encore soumis de feedback
          </p>
          <Link to="/feedback/new" className="btn btn-primary inline-block">
            Soumettre un feedback
          </Link>
        </div>
      )}
    </div>
  )
}

export default FeedbackList