import api from './api'

export const prescriptionService = {
  // Create prescription
  createPrescription: async (data) => {
    const response = await api.post('/prescriptions', data)
    return response.data
  },

  // Get prescription
  getPrescription: async (id) => {
    const response = await api.get(`/prescriptions/${id}`)
    return response.data
  },

  // Verify prescription
  verifyPrescription: async (code) => {
    const response = await api.get(`/prescriptions/verify/${code}`)
    return response.data
  },

  // Download prescription
  downloadPrescription: async (id) => {
    const response = await api.get(`/prescriptions/${id}/download`, {
      responseType: 'blob',
    })
    return response.data
  },
}