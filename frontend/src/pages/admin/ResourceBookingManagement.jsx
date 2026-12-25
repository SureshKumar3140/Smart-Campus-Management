import { useEffect, useState, useRef } from 'react'
import {
  CalendarDays,
  Clock,
  Package,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  Filter,
  AlertCircle,
  Building2,
  UserRound,
  Eye,
  Sparkles,
} from 'lucide-react'

import resourceBookingService from '../../services/resourceBookingService'
import resourceService from '../../services/resourceService'

const statusStyles = {
  Pending: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  Approved: 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]',
  Rejected: 'border border-red-200 bg-red-50 text-red-700',
  Cancelled: 'border border-[#CBE6D8] bg-[#F2F6F4] text-[#52635D]',
}

const formatDate = (value) => {
  if (!value) return '—'

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const formatTime = (value) => {
  if (!value) return '—'

  const [hours, minutes] = String(value).slice(0, 5).split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getErrorMessage = (error) =>
  error.response?.data?.detail ||
  error.response?.data?.message ||
  'Something went wrong. Please try again.'

const inputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

function ResourceBookingManagement() {
  const [bookings, setBookings] = useState([])
  const [resources, setResources] = useState([])

  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [resourceFilter, setResourceFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')

  const [selectedBooking, setSelectedBooking] = useState(null)

  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const modalHeaderRef = useRef(null)
  const [modalSpotlight, setModalSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const handleModalHeaderMouseMove = (e) => {
    if (!modalHeaderRef.current) return
    const rect = modalHeaderRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setModalSpotlight({ x, y, active: true })
  }

  const fetchData = async () => {
    setLoading(true)
    setError('')

    try {
      const [bookingResponse, resourceResponse] = await Promise.all([
        resourceBookingService.getAllBookings(),
        resourceService.getResources(),
      ])

      setBookings(bookingResponse.data.bookings || [])
      setResources(resourceResponse.data.resources || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleStatusUpdate = async (bookingId, status) => {
    const action = status.toLowerCase()

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this booking request?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')
    setUpdatingId(bookingId)

    try {
      const response = await resourceBookingService.updateBookingStatus(
        bookingId,
        status
      )

      setSuccess(
        response.data.message || `Booking ${action} successfully.`
      )

      setSelectedBooking(null)
      await fetchData()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setUpdatingId(null)
    }
  }

  const filteredBookings = bookings.filter((booking) => {
    const searchText = search.toLowerCase()

    const matchesSearch =
      !search ||
      String(booking.booking_id).includes(searchText) ||
      (booking.resource_name || '').toLowerCase().includes(searchText) ||
      (booking.booked_by || '').toLowerCase().includes(searchText) ||
      (booking.booked_by_role || '').toLowerCase().includes(searchText)

    const matchesStatus =
      !statusFilter || booking.booking_status === statusFilter

    const matchesResource =
      !resourceFilter ||
      String(booking.resource_id) === String(resourceFilter)

    const matchesDate =
      !dateFilter || String(booking.booking_date).slice(0, 10) === dateFilter

    return (
      matchesSearch &&
      matchesStatus &&
      matchesResource &&
      matchesDate
    )
  })

  const pendingCount = bookings.filter(
    (booking) => booking.booking_status === 'Pending'
  ).length

  const approvedCount = bookings.filter(
    (booking) => booking.booking_status === 'Approved'
  ).length

  const rejectedCount = bookings.filter(
    (booking) => booking.booking_status === 'Rejected'
  ).length

  const cancelledCount = bookings.filter(
    (booking) => booking.booking_status === 'Cancelled'
  ).length

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('')
    setResourceFilter('')
    setDateFilter('')
  }

  const statCards = [
    {
      label: 'Total Requests',
      value: bookings.length,
      icon: Package,
      iconClass: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
      badge: 'All Bookings',
      badgeClass: 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
    },
    {
      label: 'Pending',
      value: pendingCount,
      icon: Clock,
      iconClass: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hoverBorder: 'hover:border-[#FBBF24]',
      badge: 'Needs Review',
      badgeClass: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
    },
    {
      label: 'Approved',
      value: approvedCount,
      icon: CheckCircle2,
      iconClass: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
      badge: 'Confirmed',
      badgeClass: 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
    },
    {
      label: 'Rejected / Cancelled',
      value: rejectedCount + cancelledCount,
      icon: XCircle,
      iconClass: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
      badge: 'Closed',
      badgeClass: 'border border-[#D9F99D] bg-[#F7FEE7] text-[#3F6212]',
    },
  ]

  return (
    <div className="space-y-6 p-4 pb-8 md:p-6">
      {/* Header */}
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

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Facilities & Reservations
            </div>

            <div className="flex items-center gap-2.5">
              <Package className="h-6 w-6 text-[#4ADE80]" />
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
                Resource Bookings
              </h1>
            </div>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage campus resource booking requests from students and faculty.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="ml-auto rounded-lg p-1 hover:bg-red-100"
            aria-label="Dismiss error"
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 text-sm font-semibold text-[#15803D]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="ml-auto rounded-lg p-1 hover:bg-[#DCFCE7]"
            aria-label="Dismiss success"
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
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

                  <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A1714]">
                    {card.value}
                  </p>
                </div>

                <div
                  className={`rounded-2xl p-3.5 shadow-2xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${card.iconClass}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#15803D]">
            <Filter className="h-4 w-4" />
          </div>
          <h2 className="font-extrabold text-[#0A1714]">Filter Bookings</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="group relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search resource or user..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={inputClass}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            value={resourceFilter}
            onChange={(event) => setResourceFilter(event.target.value)}
            className={inputClass}
          >
            <option value="">All Resources</option>
            {resources.map((resource) => (
              <option
                key={resource.resource_id}
                value={resource.resource_id}
              >
                {resource.resource_name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value)}
            className={inputClass}
          />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs font-semibold text-[#5F706A]">
            Showing {filteredBookings.length} of {bookings.length} bookings
          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-bold text-[#15803D] transition hover:text-[#16A34A] hover:underline"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Booking Table */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5">
          <h2 className="text-lg font-extrabold text-[#0A1714]">
            Booking Requests
          </h2>
          <p className="mt-1 text-sm text-[#5F706A]">
            Review requests and manage their approval status.
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm font-medium text-[#5F706A]">
            <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin text-[#16A34A]" />
            Loading booking requests...
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
              <Package className="h-7 w-7" />
            </div>
            <p className="mt-3 font-bold text-[#0A1714]">
              No booking requests found
            </p>
            <p className="mt-1 text-sm text-[#5F706A]">
              Try changing your filters or check again later.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E7EFEA]">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA]">
                <tr>
                  {[
                    'Booking',
                    'Requested By',
                    'Resource',
                    'Date & Time',
                    'Priority',
                    'Status',
                    'Actions',
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-[#163029]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredBookings.map((booking) => (
                  <tr
                    key={booking.booking_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="rounded-lg border border-[#CBE6D8] bg-[#F8FBF9] px-2.5 py-1 font-mono text-xs font-bold text-[#0A1714]">
                        #{booking.booking_id}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#15803D]">
                          <UserRound className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                            {booking.booked_by || 'Unknown'}
                          </p>
                          <p className="text-xs font-medium text-[#697D76]">
                            {booking.booked_by_role || '—'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-bold text-[#0A1714]">
                        {booking.resource_name}
                      </p>
                      <p className="text-xs font-medium text-[#697D76]">
                        {booking.resource_type}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#0A1714]">
                        <CalendarDays className="h-4 w-4 text-[#16A34A]" />
                        {formatDate(booking.booking_date)}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs font-medium text-[#5F706A]">
                        <Clock className="h-3.5 w-3.5 text-[#0F766E]" />
                        {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full border border-[#CBE6D8] bg-[#F8FBF9] px-2.5 py-1 text-xs font-bold text-[#163029]">
                        {booking.priority}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                          statusStyles[booking.booking_status] ||
                          statusStyles.Cancelled
                        }`}
                      >
                        {booking.booking_status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(booking)}
                          title="View details"
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {booking.booking_status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusUpdate(
                                  booking.booking_id,
                                  'Approved'
                                )
                              }
                              disabled={updatingId === booking.booking_id}
                              title="Approve"
                              className="rounded-xl p-2 text-[#15803D] transition hover:scale-105 hover:bg-[#DCFCE7] disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleStatusUpdate(
                                  booking.booking_id,
                                  'Rejected'
                                )
                              }
                              disabled={updatingId === booking.booking_id}
                              title="Reject"
                              className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50 disabled:opacity-50"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
            <div
              ref={modalHeaderRef}
              onMouseMove={handleModalHeaderMouseMove}
              onMouseLeave={() => setModalSpotlight((s) => ({ ...s, active: false }))}
              className="relative overflow-hidden border-b border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-5 text-white"
            >
              <div
                className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                style={{
                  opacity: modalSpotlight.active ? 1 : 0,
                  background: `radial-gradient(340px circle at ${modalSpotlight.x}% ${modalSpotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
                }}
              />

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-white">
                    Booking Details
                  </h2>
                  <p className="text-xs font-semibold text-[#86EFAC]">
                    Booking #{selectedBooking.booking_id}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  aria-label="Close booking details"
                  className="rounded-xl p-2 text-[#A7BDB5] transition-all hover:rotate-90 hover:bg-white/10 hover:text-white"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-center gap-3 rounded-2xl border border-[#86EFAC] bg-gradient-to-r from-[#F0FDF4] to-[#ECFCCB]/60 p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
                  <Package className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-extrabold text-[#0A1714]">
                    {selectedBooking.resource_name}
                  </p>
                  <p className="text-xs font-semibold text-[#52635D]">
                    {selectedBooking.resource_type}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                    Requested By
                  </p>
                  <p className="mt-1 font-bold text-[#0A1714]">
                    {selectedBooking.booked_by || 'Unknown'}
                  </p>
                  <p className="text-xs font-medium text-[#5F706A]">
                    {selectedBooking.booked_by_role}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                    Status
                  </p>
                  <span
                    className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                      statusStyles[selectedBooking.booking_status] ||
                      statusStyles.Cancelled
                    }`}
                  >
                    {selectedBooking.booking_status}
                  </span>
                </div>

                <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                    Building
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[#0A1714]">
                    <Building2 className="h-4 w-4 text-[#16A34A]" />
                    {selectedBooking.building_name || 'Not specified'}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                    Priority
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#0A1714]">
                    {selectedBooking.priority}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                    Booking Date
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#0A1714]">
                    {formatDate(selectedBooking.booking_date)}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                    Time Slot
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#0A1714]">
                    {formatTime(selectedBooking.start_time)} – {formatTime(selectedBooking.end_time)}
                  </p>
                </div>
              </div>

              {selectedBooking.booking_status === 'Pending' && (
                <div className="flex gap-3 border-t border-dashed border-[#DCE7E2] pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      handleStatusUpdate(
                        selectedBooking.booking_id,
                        'Approved'
                      )
                    }
                    disabled={updatingId === selectedBooking.booking_id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:from-[#4ADE80] hover:to-[#22C55E] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleStatusUpdate(
                        selectedBooking.booking_id,
                        'Rejected'
                      )
                    }
                    disabled={updatingId === selectedBooking.booking_id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-red-500 hover:to-rose-500 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ResourceBookingManagement