import { useEffect, useState, useRef } from 'react'
import {
  Bell,
  Send,
  RefreshCw,
  Users,
  CheckCircle2,
  Mail,
  MailOpen,
  Clock,
  Megaphone,
  AlertCircle,
  GraduationCap,
  Loader2,
  Sparkles,
} from 'lucide-react'

import notificationService from '../../services/notificationService'

const notificationTypes = [
  'General',
  'Academic',
  'Examination',
  'Attendance',
  'Event',
  'Urgent',
]

const roles = ['Student', 'Faculty', 'Admin']

const typeStyles = {
  General: 'border border-[#CBE6D8] bg-[#F8FBF9] text-[#163029]',
  Academic: 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
  Examination: 'border border-[#D9F99D] bg-[#F7FEE7] text-[#3F6212]',
  Attendance: 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]',
  Event: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  Urgent: 'border border-red-200 bg-red-50 text-red-700',
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function NotificationManagement() {
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    notification_type: 'General',
  })

  const [selectedRoles, setSelectedRoles] = useState([])

  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const fetchHistory = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await notificationService.getAdminHistory(50)

      const data = response.data

      setHistory(
        Array.isArray(data)
          ? data
          : data.notifications || data.history || []
      )
    } catch (err) {
      console.error('Failed to fetch notification history:', err)

      setError(
        err.response?.data?.detail ||
          'Unable to load notification history.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHistory()
  }, [])

  const handleInputChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleRoleChange = (role) => {
    setSelectedRoles((previous) =>
      previous.includes(role)
        ? previous.filter((item) => item !== role)
        : [...previous, role]
    )
  }

  const handleSendNotification = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!formData.title.trim()) {
      setError('Please enter a notification title.')
      return
    }

    if (!formData.message.trim()) {
      setError('Please enter a notification message.')
      return
    }

    try {
      setSending(true)

      const payload = {
        title: formData.title.trim(),
        message: formData.message.trim(),
        notification_type: formData.notification_type,
        target_roles: selectedRoles.length > 0 ? selectedRoles : null,
      }

      const response = await notificationService.createNotification(payload)

      const count =
        response.data?.created_count ??
        response.data?.recipient_count ??
        response.data?.count

      setSuccess(
        count !== undefined
          ? `Notification sent successfully to ${count} users.`
          : response.data?.message || 'Notification sent successfully.'
      )

      setFormData({
        title: '',
        message: '',
        notification_type: 'General',
      })

      setSelectedRoles([])

      await fetchHistory()
    } catch (err) {
      console.error('Failed to send notification:', err)

      setError(
        err.response?.data?.detail ||
          'Unable to send notification. Please try again.'
      )
    } finally {
      setSending(false)
    }
  }

  const totalRecipients = history.reduce(
    (total, item) => total + Number(item.recipients || 0),
    0
  )

  const totalRead = history.reduce(
    (total, item) => total + Number(item.read_count || 0),
    0
  )

  const totalUnread = history.reduce(
    (total, item) => total + Number(item.unread_count || 0),
    0
  )

  const inputClass =
    'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-4 py-3 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

  const labelClass =
    'mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]'

  const summaryCards = [
    {
      label: 'Notifications Sent',
      value: history.length,
      valueClass: 'text-[#0A1714]',
      icon: Bell,
      iconClass: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
      badge: 'Broadcasts',
      badgeClass: 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
    },
    {
      label: 'Total Recipients',
      value: totalRecipients,
      valueClass: 'text-[#0A1714]',
      icon: Users,
      iconClass: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
      badge: 'Reach',
      badgeClass: 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
    },
    {
      label: 'Read Notifications',
      value: totalRead,
      valueClass: 'text-[#15803D]',
      icon: MailOpen,
      iconClass: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
      badge: 'Opened',
      badgeClass: 'border border-[#D9F99D] bg-[#F7FEE7] text-[#3F6212]',
    },
    {
      label: 'Unread Notifications',
      value: totalUnread,
      valueClass: 'text-[#B45309]',
      icon: Mail,
      iconClass: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hoverBorder: 'hover:border-[#FBBF24]',
      badge: 'Pending',
      badgeClass: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
    },
  ]

  return (
    <div className="space-y-6 p-4 pb-8 md:p-6">
      {/* PAGE HEADER */}

      <div
        ref={headerRef}
        onMouseMove={handleHeaderMouseMove}
        onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
        className="relative overflow-hidden rounded-3xl border border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-6 text-white shadow-[0_18px_42px_-12px_rgba(10,23,20,0.3)]"
      >
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(400px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Campus Alerts & Updates
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Notification Management
            </h1>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              Broadcast announcements and manage university notifications.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchHistory}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh History
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon

          return (
            <div
              key={card.label}
              className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${card.hoverBorder}`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${card.ribbon}`}
              />

              <div className="mt-1 flex items-start justify-between">
                <div>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${card.badgeClass}`}
                  >
                    {card.badge}
                  </span>

                  <p className="mt-2.5 text-sm font-semibold text-[#52635D]">
                    {card.label}
                  </p>

                  <h2
                    className={`mt-1 text-2xl font-extrabold tracking-tight ${card.valueClass}`}
                  >
                    {card.value}
                  </h2>
                </div>

                <div
                  className={`rounded-2xl p-3.5 shadow-2xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${card.iconClass}`}
                >
                  <Icon size={22} strokeWidth={2} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* NOTIFICATION COMPOSER */}

      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex items-center gap-3 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/60 p-5">
          <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-2.5 text-[#15803D]">
            <Megaphone size={21} />
          </div>

          <div>
            <h2 className="font-extrabold text-[#0A1714]">
              Compose Notification
            </h2>
            <p className="text-sm text-[#5F706A]">
              Create and broadcast a new announcement.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSendNotification}
          className="space-y-5 p-5"
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label className={labelClass}>Notification Title</label>
                <span className="mb-2 text-[11px] font-semibold text-[#697D76]">
                  {formData.title.length}/150
                </span>
              </div>

              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                maxLength={150}
                placeholder="Enter notification title"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>Notification Category</label>

              <select
                name="notification_type"
                value={formData.notification_type}
                onChange={handleInputChange}
                className={inputClass}
              >
                {notificationTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Notification Message</label>

            <textarea
              name="message"
              value={formData.message}
              onChange={handleInputChange}
              rows={5}
              placeholder="Write your notification message here..."
              className={`${inputClass} resize-y`}
              required
            />
          </div>

          {/* TARGET ROLES */}

          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wide text-[#163029]">
                Send Notification To
              </label>

              <span className="rounded-full border border-[#CBE6D8] bg-[#F8FBF9] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                {selectedRoles.length > 0
                  ? `${selectedRoles.length} role(s) selected`
                  : 'All Active Users'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {roles.map((role) => {
                const selected = selectedRoles.includes(role)

                const RoleIcon =
                  role === 'Student'
                    ? GraduationCap
                    : role === 'Faculty'
                      ? Users
                      : Bell

                return (
                  <label
                    key={role}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition-all ${
                      selected
                        ? 'border-[#22C55E] bg-[#F0FDF4] shadow-[0_6px_16px_rgba(34,197,94,0.14)]'
                        : 'border-[#E2EBE7] bg-[#F8FBF9] hover:border-[#CBE6D8] hover:bg-white'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => handleRoleChange(role)}
                      className="h-4 w-4 rounded accent-[#16A34A]"
                    />

                    <RoleIcon
                      size={19}
                      className={selected ? 'text-[#15803D]' : 'text-[#5F706A]'}
                    />

                    <span
                      className={`text-sm font-bold ${
                        selected ? 'text-[#0A1714]' : 'text-[#52635D]'
                      }`}
                    >
                      {role}
                    </span>
                  </label>
                )
              })}
            </div>

            <p className="mt-2 text-xs text-[#5F706A]">
              Leave all roles unchecked to send the notification to every active user.
            </p>
          </div>

          {/* ALERTS */}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-3.5 text-sm font-semibold text-[#15803D]"
            >
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#16A34A]" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex justify-end border-t border-dashed border-[#DCE7E2] pt-4">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-6 py-3 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.35)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sending ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send size={17} />
                  Send Notification
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* NOTIFICATION HISTORY */}

      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex flex-col justify-between gap-3 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-extrabold text-[#0A1714]">
              Notification History
            </h2>

            <p className="mt-1 text-sm text-[#5F706A]">
              Previously broadcast notifications and their read status.
            </p>
          </div>

          <span className="w-fit rounded-full border border-[#CBE6D8] bg-white px-3 py-1 text-xs font-bold text-[#163029]">
            Latest 50 records
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm font-medium text-[#5F706A]">
            <Loader2 size={20} className="animate-spin text-[#16A34A]" />
            Loading notification history...
          </div>
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
              <Bell size={28} />
            </div>

            <h3 className="font-bold text-[#0A1714]">
              No notifications yet
            </h3>

            <p className="mt-1 text-sm text-[#5F706A]">
              Notifications sent by the Admin will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-5 py-3.5">Notification</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Date Sent</th>
                  <th className="px-5 py-3.5 text-center">Recipients</th>
                  <th className="px-5 py-3.5 text-center">Read</th>
                  <th className="px-5 py-3.5 text-center">Unread</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {history.map((item, index) => (
                  <tr
                    key={item.notification_id || `${item.title}-${item.created_at}-${index}`}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="max-w-sm px-5 py-4">
                      <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                        {item.title}
                      </p>

                      <p className="mt-1 line-clamp-2 text-xs text-[#697D76]">
                        {item.message}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                          typeStyles[item.notification_type] ||
                          typeStyles.General
                        }`}
                      >
                        {item.notification_type || 'General'}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-[#52635D]">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <Clock size={14} className="text-[#16A34A]" />
                        {formatDate(item.created_at)}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-center font-bold text-[#0A1714]">
                      {item.recipients ?? 0}
                    </td>

                    <td className="px-5 py-4 text-center font-bold text-[#15803D]">
                      {item.read_count ?? 0}
                    </td>

                    <td className="px-5 py-4 text-center font-bold text-[#B45309]">
                      {item.unread_count ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}