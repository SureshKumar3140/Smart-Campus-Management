
import axios from 'axios'

const API = axios.create({
  baseURL: 'http://localhost:8000',
})

// Attach authentication token to every request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error)
)

// Get applications by status
export const getApplications = async (status = 'Pending') => {
  const response = await API.get('/applications/', {
    params: status === 'All' ? {} : { status },
  })

  return response.data
}

// Approve application
export const approveApplication = async (applicationId) => {
  const response = await API.post(
    `/applications/${applicationId}/approve`
  )

  return response.data
}

// Reject application
export const rejectApplication = async (applicationId, reason) => {
  const response = await API.post(
    `/applications/${applicationId}/reject`,
    {
      rejection_reason: reason,
    }
  )

  return response.data
}

// Get student courses
export const getStudentCourses = async (studentId) => {
  const response = await API.get(`/students/${studentId}/courses`)
  return response.data
}
