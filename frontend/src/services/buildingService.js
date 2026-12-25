
import api from './api'

export const getBuildings = async () => {
  const response = await api.get('/buildings/')
  return response.data
}

export const getBuildingById = async (buildingId) => {
  const response = await api.get(`/buildings/${buildingId}`)
  return response.data
}

export const createBuilding = async (buildingData) => {
  const response = await api.post('/buildings/', buildingData)
  return response.data
}

export const updateBuilding = async (buildingId, buildingData) => {
  const response = await api.put(
    `/buildings/${buildingId}`,
    buildingData
  )
  return response.data
}

export const deleteBuilding = async (buildingId) => {
  const response = await api.delete(`/buildings/${buildingId}`)
  return response.data
}
