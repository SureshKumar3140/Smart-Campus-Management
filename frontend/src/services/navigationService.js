
import api from './api'

const navigationService = {
  // Location options
  getLocationOptions: () =>
    api.get('/navigation/locations/options'),

  // Locations
  getLocations: (params = {}) =>
    api.get('/navigation/locations', { params }),

  getLocationById: (locationId) =>
    api.get(`/navigation/locations/${locationId}`),

  createLocation: (data) =>
    api.post('/navigation/locations', data),

  updateLocation: (locationId, data) =>
    api.put(`/navigation/locations/${locationId}`, data),

  deleteLocation: (locationId) =>
    api.delete(`/navigation/locations/${locationId}`),

  // Route options
  getRouteOptions: () =>
    api.get('/navigation/routes/options'),

  // Routes
  getRoutes: (params = {}) =>
    api.get('/navigation/routes', { params }),

  lookupRoute: (sourceLocationId, destinationLocationId) =>
    api.get('/navigation/routes/lookup', {
      params: {
        source_location_id: sourceLocationId,
        destination_location_id: destinationLocationId,
      },
    }),

  createRoute: (data) =>
    api.post('/navigation/routes', data),

  updateRoute: (routeId, data) =>
    api.put(`/navigation/routes/${routeId}`, data),

  deleteRoute: (routeId) =>
    api.delete(`/navigation/routes/${routeId}`),
}

export default navigationService
