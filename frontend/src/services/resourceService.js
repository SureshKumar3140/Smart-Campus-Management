
import api from './api'

const resourceService = {
  getResources: (params = {}) =>
    api.get('/resources/', { params }),

  getResourceOptions: () =>
    api.get('/resources/options'),

  getResourceById: (resourceId) =>
    api.get(`/resources/${resourceId}`),

  createResource: (data) =>
    api.post('/resources/', data),

  updateResource: (resourceId, data) =>
    api.put(`/resources/${resourceId}`, data),

  deleteResource: (resourceId) =>
    api.delete(`/resources/${resourceId}`),
}

export default resourceService
