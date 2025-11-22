import api from './api'

export const feedbackService = {
  // Create feedback
  createFeedback: async (data) => {
    const response = await api.post('/feedback', data)
    return response.data
  },

  // Get all feedback (admin)
  getAllFeedback: async (params = {}) => {
    const response = await api.get('/feedback', { params })
    return response.data
  },

  // Get my feedback
  getMyFeedback: async () => {
    const response = await api.get('/feedback/my-feedback')
    return response.data
  },

  // Get feedback
  getFeedback: async (id) => {
    const response = await api.get(`/feedback/${id}`)
    return response.data
  },

  // Respond to feedback
  respondToFeedback: async (id, data) => {
    const response = await api.post(`/feedback/${id}/respond`, data)
    return response.data
  },

  // Get stats
  getStats: async (params = {}) => {
    const response = await api.get('/feedback/stats', { params })
    return response.data
  },
}