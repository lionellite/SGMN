import api from './api'

export const consultationService = {
  // Create consultation
  createConsultation: async (data) => {
    const response = await api.post('/consultations', data)
    return response.data
  },

  // Get consultation
  getConsultation: async (id) => {
    const response = await api.get(`/consultations/${id}`)
    return response.data
  },

  // Update consultation
  updateConsultation: async (id, data) => {
    const response = await api.put(`/consultations/${id}`, data)
    return response.data
  },

  // Get stats
  getStats: async () => {
    const response = await api.get('/consultations/stats')
    return response.data
  },
}