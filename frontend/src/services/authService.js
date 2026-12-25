
import api from './api'

export const loginUser = async (email, password) => {
  const response = await api.post('/auth/login', {
    email,
    password,
  })

  return response.data
}

export const getCurrentUser = async (token) => {
  const response = await api.get('/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

export const activateAccount = async (data) => {
  const response = await api.post('/auth/activate', data)
  return response.data
}

export const changePassword = async (data, token) => {
  const response = await api.post('/auth/change-password', data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}
