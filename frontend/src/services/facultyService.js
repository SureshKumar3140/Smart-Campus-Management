
import api from './api'

// Get all faculty members
export const getFaculty = async () => {
  const response = await api.get('/faculty/admin')
  return response.data
}

// Get departments for faculty form
export const getFacultyDepartments = async () => {
  const response = await api.get('/faculty/admin/departments')
  return response.data
}

// Get one faculty member
export const getFacultyById = async (facultyId) => {
  const response = await api.get(`/faculty/admin/${facultyId}`)
  return response.data
}

// Create faculty and login account
export const createFaculty = async (facultyData) => {
  const response = await api.post('/faculty/admin', facultyData)
  return response.data
}

// Update faculty
export const updateFaculty = async (facultyId, facultyData) => {
  const response = await api.put(
    `/faculty/admin/${facultyId}`,
    facultyData
  )
  return response.data
}

// Delete faculty
export const deleteFaculty = async (facultyId) => {
  const response = await api.delete(`/faculty/admin/${facultyId}`)
  return response.data
}
