
import api from './api'

// ================================
// DEPARTMENT MANAGEMENT
// ================================

export const getDepartments = async () => {
  const response = await api.get('/academic/departments')
  return response.data
}

export const getDepartmentById = async (departmentId) => {
  const response = await api.get(`/academic/departments/${departmentId}`)
  return response.data
}

export const createDepartment = async (departmentData) => {
  const response = await api.post('/academic/departments', departmentData)
  return response.data
}

export const updateDepartment = async (departmentId, departmentData) => {
  const response = await api.put(
    `/academic/departments/${departmentId}`,
    departmentData
  )
  return response.data
}

export const deleteDepartment = async (departmentId) => {
  const response = await api.delete(`/academic/departments/${departmentId}`)
  return response.data
}

// ================================
// PROGRAM MANAGEMENT
// ================================

export const getPrograms = async (departmentId = null) => {
  const params = {}

  if (departmentId) {
    params.department_id = departmentId
  }

  const response = await api.get('/academic/programs', { params })
  return response.data
}

export const getProgramById = async (programId) => {
  const response = await api.get(`/academic/programs/${programId}`)
  return response.data
}

export const createProgram = async (programData) => {
  const response = await api.post('/academic/programs', programData)
  return response.data
}

export const updateProgram = async (programId, programData) => {
  const response = await api.put(
    `/academic/programs/${programId}`,
    programData
  )
  return response.data
}

export const deleteProgram = async (programId) => {
  const response = await api.delete(`/academic/programs/${programId}`)
  return response.data
}
