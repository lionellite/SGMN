import api from './api'

export const pharmacyService = {
  // Get pharmacies
  getPharmacies: async (params = {}) => {
    const response = await api.get('/pharmacies', { params })
    return response.data
  },

  // Get pharmacy
  getPharmacy: async (id) => {
    const response = await api.get(`/pharmacies/${id}`)
    return response.data
  },

  // Create pharmacy
  createPharmacy: async (data) => {
    const response = await api.post('/pharmacies', data)
    return response.data
  },

  // Get pharmacy stock
  getStock: async (pharmacyId, params = {}) => {
    const response = await api.get(`/pharmacies/${pharmacyId}/stock`, { params })
    return response.data
  },

  // Update stock
  updateStock: async (pharmacyId, data) => {
    const response = await api.post(`/pharmacies/${pharmacyId}/stock`, data)
    return response.data
  },

  // Search medication
  searchMedication: async (data) => {
    const response = await api.post('/pharmacies/search-medication', data)
    return response.data
  },

  // Deliver prescription
  deliverPrescription: async (data) => {
    const response = await api.post('/pharmacies/deliver', data)
    return response.data
  },

  // Get patient deliveries
  getDeliveries: async (pid) => {
    const response = await api.get(`/pharmacies/deliveries/patient/${pid}`)
    return response.data
  },
}