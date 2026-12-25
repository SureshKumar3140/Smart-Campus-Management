
import axios from 'axios'

const API = axios.create({
  baseURL: 'http://localhost:8000',
})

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

// ======================================================
// TIMETABLE OPTIONS AND CRUD
// ======================================================

export const getTimetableOptions = async () => {
  return (await API.get('/admin/timetable/options')).data
}

export const getAdminTimetable = async (filters = {}) => {
  return (
    await API.get('/admin/timetable/', {
      params: filters,
    })
  ).data
}

export const createTimetableEntry = async (data) => {
  return (await API.post('/admin/timetable/', data)).data
}

export const updateTimetableEntry = async (id, data) => {
  return (await API.put(`/admin/timetable/${id}`, data)).data
}

export const deleteTimetableEntry = async (id) => {
  return (await API.delete(`/admin/timetable/${id}`)).data
}

// ======================================================
// SINGLE-BATCH TIMETABLE BUILDER
// ======================================================

export const previewBulkTimetable = async (data) => {
  return (
    await API.post('/admin/timetable/bulk/preview', data)
  ).data
}

export const generateBulkTimetable = async (data) => {
  return (
    await API.post('/admin/timetable/bulk/generate', data)
  ).data
}

// ======================================================
// GLOBAL TIMETABLE GENERATOR
// ======================================================

export const previewGlobalTimetable = async (data) => {
  return (
    await API.post('/admin/timetable/global/preview', data)
  ).data
}

export const generateGlobalTimetable = async (data) => {
  return (
    await API.post('/admin/timetable/global/generate', data)
  ).data
}

// ======================================================
// SELECTIVE BULK TIMETABLE MANAGEMENT
// ======================================================

export const getBulkTimetableFilters = async (academicYear) => {
  return (
    await API.get('/admin/timetable/bulk-management/filters', {
      params: {
        academic_year: academicYear,
      },
    })
  ).data
}

export const getBulkTimetableEntries = async (filters = {}) => {
  return (
    await API.get('/admin/timetable/bulk-management/entries', {
      params: filters,
    })
  ).data
}

export const deleteSelectedTimetableEntries = async (data) => {
  return (
    await API.post(
      '/admin/timetable/bulk-management/delete-selected',
      data
    )
  ).data
}
