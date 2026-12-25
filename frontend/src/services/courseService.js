
import api from './api'

// Get all courses with optional filters
export const getCourses = async (filters = {}) => {
  const params = {}

  if (filters.program_id) params.program_id = filters.program_id
  if (filters.semester) params.semester = filters.semester
  if (filters.faculty_id) params.faculty_id = filters.faculty_id

  const response = await api.get('/courses/', { params })
  return response.data
}

// Get course options for dropdowns
export const getCourseOptions = async () => {
  const response = await api.get('/courses/options')
  return response.data
}

// Get one course
export const getCourseById = async (courseId) => {
  const response = await api.get(`/courses/${courseId}`)
  return response.data
}

// Create course
export const createCourse = async (courseData) => {
  const response = await api.post('/courses/', courseData)
  return response.data
}

// Update course
export const updateCourse = async (courseId, courseData) => {
  const response = await api.put(`/courses/${courseId}`, courseData)
  return response.data
}

// Delete course
export const deleteCourse = async (courseId) => {
  const response = await api.delete(`/courses/${courseId}`)
  return response.data
}
