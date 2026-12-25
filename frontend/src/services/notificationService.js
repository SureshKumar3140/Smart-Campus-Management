
import api from './api'

const notificationService = {
  // Get notifications for the logged-in user
  getMyNotifications: (params = {}) =>
    api.get('/notifications/me', { params }),

  // Mark one notification as read
  markAsRead: (notificationId) =>
    api.patch(`/notifications/${notificationId}/read`),

  // Mark all notifications as read
  markAllAsRead: () =>
    api.patch('/notifications/read-all'),

  // Admin: publish a notification
  createNotification: (data) =>
    api.post('/notifications/', data),

  // Admin: get notification history
  getAdminHistory: (limit = 50) =>
    api.get('/notifications/admin/history', {
      params: { limit }
    })
}

export default notificationService
