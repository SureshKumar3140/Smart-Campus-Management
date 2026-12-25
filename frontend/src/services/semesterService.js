
import api from './api'


// Get all academic semesters
export const getSemesters = async () => {
  const response = await api.get('/semesters')
  return response.data
}


// Get a semester by ID
export const getSemesterById = async (semesterId) => {
  const response = await api.get(`/semesters/${semesterId}`)
  return response.data
}


// Create a semester
export const createSemester = async (data) => {
  const response = await api.post('/semesters', data)
  return response.data
}


// Update a semester
export const updateSemester = async (semesterId, data) => {
  const response = await api.put(`/semesters/${semesterId}`, data)
  return response.data
}


// Delete a semester
export const deleteSemester = async (semesterId) => {
  const response = await api.delete(`/semesters/${semesterId}`)
  return response.data
}
