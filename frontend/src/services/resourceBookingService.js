
import api from './api'

const resourceBookingService = {
  // Student / Faculty
  getAvailableResources: () =>
    api.get('/resource-bookings/resources'),

  createBooking: (data) =>
    api.post('/resource-bookings/', data),

  getMyBookings: (params = {}) =>
    api.get('/resource-bookings/my', { params }),

  cancelMyBooking: (bookingId) =>
    api.patch(`/resource-bookings/${bookingId}/cancel`),

  // Admin
  getAllBookings: (params = {}) =>
    api.get('/resource-bookings/admin', { params }),

  updateBookingStatus: (bookingId, bookingStatus) =>
    api.patch(`/resource-bookings/admin/${bookingId}/status`, {
      booking_status: bookingStatus,
    }),
}

export default resourceBookingService
