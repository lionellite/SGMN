import api from './api'

export const patientService = {
  // Get all patients
  getPatients: async (params = {}) => {
    const response = await api.get('/patients', { params })
    return response.data
  },

  // Get patient by PID
  getPatient: async (pid) => {
    const response = await api.get(`/patients/${pid}`)
    return response.data
  },

  // Update patient
  updatePatient: async (pid, data) => {
    const response = await api.put(`/patients/${pid}`, data)
    return response.data
  },

  // Add allergy
  addAllergy: async (pid, allergyData) => {
    const response = await api.post(`/patients/${pid}/allergies`, allergyData)
    return response.data
  },

  // Get patient consultations
  getConsultations: async (pid) => {
    const response = await api.get(`/consultations/patient/${pid}`)
    return response.data
  },

  // Get patient prescriptions
  getPrescriptions: async (pid) => {
    const response = await api.get(`/prescriptions/patient/${pid}`)
    return response.data
  },

  // Get patient reminders
  getReminders: async (pid) => {
    const response = await api.get(`/reminders/patient/${pid}`)
    return response.data
  },
}