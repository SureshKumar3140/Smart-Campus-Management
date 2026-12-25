import { useEffect, useRef, useState } from 'react'
import {
  Bell,
  CalendarDays,
  ClipboardList,
  AlertTriangle,
  BookOpen,
  CheckCheck,
  Check,
  RefreshCw,
  Inbox,
  BellRing,
  Sparkles,
} from 'lucide-react'

import notificationService from '../services/notificationService'

const notificationIcons = {
  General: Bell,
  Academic: BookOpen,
  Examination: CalendarDays,
  Attendance: ClipboardList,
  Event: CalendarDays,
  Urgent: AlertTriangle,
}

const notificationStyles = {
  General: 'bg-[#F0F5F2] text-[#52635D]',
  Academic: 'bg-[#DCFCE7] text-[#15803D]',
  Examination: 'bg-[#CCFBF1] text-[#0F766E]',
  Attendance: 'bg-[#ECFCCB] text-[#3F6212]',
  Event: 'bg-[#D1FAE5] text-[#047857]',
  Urgent: 'bg-red-100 text-red-600',
}

const formatDate = (dateString) => {
  if (!dateString) return '—'

  return new Date(dateString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [filter, setFilter] = useState('All')
  const [markingId, setMarkingId] = useState(null)
  const [markingAll, setMarkingAll] = useState(false)

  const heroRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  // --------------------------------------------------
  // FETCH NOTIFICATIONS
  // --------------------------------------------------

  const fetchNotifications = async () => {
    try {
      setLoading(true)
      setError('')

      const response =
        await notificationService.getMyNotifications()

      setNotifications(response.data.notifications || [])
      setUnreadCount(response.data.unread_count || 0)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load notifications. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  // --------------------------------------------------
  // MARK ONE AS READ
  // --------------------------------------------------

  const handleMarkAsRead = async (notificationId) => {
    try {
      setMarkingId(notificationId)
      setError('')
      setSuccess('')

      await notificationService.markAsRead(notificationId)

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.notification_id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      )

      setUnreadCount((previous) => Math.max(0, previous - 1))

      setSuccess('Notification marked as read.')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to update notification.'
      )
    } finally {
      setMarkingId(null)
    }
  }

  // --------------------------------------------------
  // MARK ALL AS READ
  // --------------------------------------------------

  const handleMarkAllAsRead = async () => {
    try {
      setMarkingAll(true)
      setError('')
      setSuccess('')

      await notificationService.markAllAsRead()

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      )

      setUnreadCount(0)
      setSuccess('All notifications marked as read.')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to mark all notifications as read.'
      )
    } finally {
      setMarkingAll(false)
    }
  }

  // --------------------------------------------------
  // FILTER NOTIFICATIONS
  // --------------------------------------------------

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === 'Unread') return !notification.is_read
    if (filter === 'Read') return notification.is_read

    return true
  })

  // --------------------------------------------------
  // PAGE UI
  // --------------------------------------------------

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
        className="relative overflow-hidden rounded-3xl border border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-6 text-white shadow-[0_18px_42px_-12px_rgba(10,23,20,0.3)]"
      >
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.25), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Campus Alerts & Bulletins
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
                Notifications
              </h1>

              {unreadCount > 0 && (
                <span className="rounded-full border border-[#FBBF24]/50 bg-[#F59E0B]/20 px-3 py-0.5 text-xs font-extrabold text-[#FDE68A]">
                  {unreadCount} New
                </span>
              )}
            </div>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              Stay updated with announcements and important information.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchNotifications}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={`text-[#86EFAC] ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleMarkAllAsRead}
              disabled={unreadCount === 0 || markingAll || loading}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              <CheckCheck size={16} />
              {markingAll ? 'Updating...' : 'Mark All Read'}
            </button>
          </div>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#2DD4BF] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">
                Total Notifications
              </p>

              <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {notifications.length}
              </h3>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] p-3.5 text-[#0F766E] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <Bell size={22} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#FBBF24] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#D97706]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">
                Unread
              </p>

              <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {unreadCount}
              </h3>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] p-3.5 text-[#B45309] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <BellRing size={22} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#4ADE80] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#16A34A]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">
                Read
              </p>

              <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {notifications.length - unreadCount}
              </h3>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-3.5 text-[#15803D] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <CheckCheck size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* FEEDBACK */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] px-4 py-3 text-sm font-bold text-[#15803D]"
        >
          {success}
        </div>
      )}

      {/* FILTERS */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="font-extrabold text-[#0A1714]">
            Your Notifications
          </h2>

          <p className="mt-0.5 text-xs font-semibold text-[#5F706A]">
            {filteredNotifications.length} notification(s) displayed
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Unread', 'Read'].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-2xl px-4 py-2 text-sm font-bold transition-all duration-200 ${
                filter === value
                  ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)]'
                  : 'border border-[#E2EBE7] bg-[#F8FBF9] text-[#52635D] hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]'
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      {/* NOTIFICATION LIST */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <RefreshCw
              size={28}
              className="animate-spin text-[#16A34A]"
            />

            <p className="mt-3 text-sm font-bold text-[#163029]">
              Loading notifications...
            </p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16">
            <div className="rounded-2xl bg-[#F0FDF4] p-4 text-[#16A34A]">
              <Inbox size={32} />
            </div>

            <h3 className="mt-4 font-extrabold text-[#0A1714]">
              {filter === 'Unread'
                ? 'No Unread Notifications'
                : filter === 'Read'
                  ? 'No Read Notifications'
                  : 'No Notifications Yet'}
            </h3>

            <p className="mt-1 text-center text-sm text-[#5F706A]">
              {filter === 'All'
                ? 'You will see university announcements and updates here.'
                : 'There are no notifications in this category.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E7EFEA]">
            {filteredNotifications.map((notification) => {
              const Icon =
                notificationIcons[notification.notification_type] || Bell

              const iconStyle =
                notificationStyles[notification.notification_type] ||
                notificationStyles.General

              return (
                <div
                  key={notification.notification_id}
                  className={`flex gap-4 p-5 transition-colors hover:bg-[#F7FCF9] sm:px-6 ${
                    !notification.is_read
                      ? 'border-l-4 border-l-[#22C55E] bg-[#F0FDF4]/55'
                      : ''
                  }`}
                >
                  {/* ICON */}
                  <div className={`h-fit shrink-0 rounded-2xl p-3 ${iconStyle}`}>
                    <Icon size={21} />
                  </div>

                  {/* CONTENT */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm ${
                          notification.is_read
                            ? 'font-semibold text-[#52635D]'
                            : 'font-extrabold text-[#0A1714]'
                        }`}
                      >
                        {notification.title}
                      </h3>

                      {!notification.is_read && (
                        <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.7)]" />
                      )}
                    </div>

                    <p className="mt-2 whitespace-pre-wrap text-sm text-[#52635D]">
                      {notification.message}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <span className="text-xs font-semibold text-[#697D76]">
                        {formatDate(notification.created_at)}
                      </span>

                      <span className="rounded-xl border border-[#E2EBE7] bg-[#F8FBF9] px-2.5 py-0.5 text-xs font-bold text-[#163029]">
                        {notification.notification_type}
                      </span>

                      {notification.is_read && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2 py-0.5 text-xs font-bold text-[#15803D]">
                          <Check size={13} />
                          Read
                        </span>
                      )}
                    </div>
                  </div>

                  {/* ACTION */}
                  {!notification.is_read && (
                    <div className="shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleMarkAsRead(notification.notification_id)
                        }
                        disabled={markingId === notification.notification_id}
                        title="Mark as read"
                        className="rounded-2xl border border-[#BBF7D0] bg-white p-2.5 text-[#15803D] transition hover:bg-[#DCFCE7] disabled:opacity-50"
                      >
                        {markingId === notification.notification_id ? (
                          <RefreshCw size={18} className="animate-spin" />
                        ) : (
                          <CheckCheck size={18} />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}