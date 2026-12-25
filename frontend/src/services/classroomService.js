
import api from './api'

export const getClassrooms = async (filters = {}) => {
  const response = await api.get('/classrooms/', {
    params: filters,
  })
  return response.data
}

export const getClassroomById = async (classroomId) => {
  const response = await api.get(`/classrooms/${classroomId}`)
  return response.data
}

export const getClassroomOptions = async () => {
  const response = await api.get('/classrooms/options')
  return response.data
}

export const createClassroom = async (classroomData) => {
  const response = await api.post('/classrooms/', classroomData)
  return response.data
}

export const updateClassroom = async (classroomId, classroomData) => {
  const response = await api.put(
    `/classrooms/${classroomId}`,
    classroomData
  )
  return response.data
}

export const deleteClassroom = async (classroomId) => {
  const response = await api.delete(`/classrooms/${classroomId}`)
  return response.data
}
