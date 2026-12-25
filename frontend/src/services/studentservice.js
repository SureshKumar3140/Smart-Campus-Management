
import axios from 'axios'

const API = axios.create({
  baseURL: 'http://localhost:8000',
})

// Automatically attach JWT token to API requests
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Students
export const getStudents = async () => {
  const response = await API.get('/students/')
  return response.data
}

export const getStudentById = async (id) => {
  const response = await API.get(`/students/${id}`)
  return response.data
}

export const getDepartments = async () => {
  const response = await API.get('/students/departments')
  return response.data
}

export const getPrograms = async (departmentId = null) => {
  const response = await API.get('/students/programs', {
    params: departmentId ? { department_id: departmentId } : {},
  })

  return response.data
}

export const createStudent = async (studentData) => {
  const response = await API.post('/students/', studentData)
  return response.data
}

export const updateStudent = async (id, studentData) => {
  const response = await API.put(`/students/${id}`, studentData)
  return response.data
}

export const deleteStudent = async (id) => {
  const response = await API.delete(`/students/${id}`)
  return response.data
}

// Student courses
export const getStudentCourses = async (studentId) => {
  const response = await API.get(`/students/${studentId}/courses`)
  return response.data
}

// Student timetable
export const getStudentTimetable = async (studentId) => {
  const response = await API.get(`/students/${studentId}/timetable`)
  return response.data
}

// Student attendance
export const getStudentAttendance = async (studentId) => {
  const response = await API.get(`/students/${studentId}/attendance`)
  return response.data
}
export const getMyExaminations = async () => {
  const response = await API.get('/student-examinations/me')
  return response.data
}