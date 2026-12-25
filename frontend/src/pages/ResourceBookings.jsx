import { useEffect, useRef, useState } from 'react'
import {
  Package,
  CalendarDays,
  Clock,
  Building2,
  Plus,
  RefreshCw,
  XCircle,
  CheckCircle2,
  AlertCircle,
  History,
  Sparkles,
} from 'lucide-react'

import resourceBookingService from '../services/resourceBookingService'

const today = new Date().toISOString().split('T')[0]

const emptyForm = {
  resource_id: '',
  booking_date: today,
  start_time: '',
  end_time: '',
  priority: 3,
}

const controlClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

const statusStyles = {
  Pending: 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
  Approved: 'bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]',
  Rejected: 'bg-red-100 text-red-700 border border-red-200',
  Cancelled: 'bg-[#F0F5F2] text-[#52635D] border border-[#E2EBE7]',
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

function ResourceBookings() {
  const [resources, setResources] = useState([])
  const [bookings, setBookings] = useState([])
  const [form, setForm] = useState(emptyForm)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [cancellingId, setCancellingId] = useState(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [activeTab, setActiveTab] = useState('book')

  const heroRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const fetchData = async () => {
    setLoading(true)
    setError('')

    try {
      const [resourceResponse, bookingResponse] = await Promise.all([
        resourceBookingService.getAvailableResources(),
        resourceBookingService.getMyBookings(),
      ])

      setResources(resourceResponse.data.resources || [])
      setBookings(bookingResponse.data.bookings || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: name === 'priority' ? Number(value) : value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!form.resource_id) {
      setError('Please select a resource.')
      return
    }

    if (!form.start_time || !form.end_time) {
      setError('Please select both start and end times.')
      return
    }

    if (form.end_time <= form.start_time) {
      setError('End time must be later than start time.')
      return
    }

    setSubmitting(true)

    try {
      const payload = {
        ...form,
        resource_id: Number(form.resource_id),
        priority: Number(form.priority),
      }

      const response = await resourceBookingService.createBooking(payload)

      setSuccess(
        response.data.message || 'Booking request submitted successfully.'
      )

      setForm(emptyForm)
      await fetchData()
      setActiveTab('history')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = async (bookingId) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this booking?'
    )

    if (!confirmed) return

    setError('')
    setSuccess('')
    setCancellingId(bookingId)

    try {
      const response =
        await resourceBookingService.cancelMyBooking(bookingId)

      setSuccess(response.data.message || 'Booking cancelled successfully.')
      await fetchData()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setCancellingId(null)
    }
  }

  const pendingCount = bookings.filter(
    (booking) => booking.booking_status === 'Pending'
  ).length

  const approvedCount = bookings.filter(
    (booking) => booking.booking_status === 'Approved'
  ).length

  const cancelledCount = bookings.filter(
    (booking) => booking.booking_status === 'Cancelled'
  ).length

  return (
    <div className="space-y-6">
      {/* Header */}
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
              Campus Facilities & Equipment
            </div>

            <div className="flex items-center gap-2.5">
              <Package className="h-6 w-6 text-[#86EFAC]" />
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
                Resource Booking
              </h1>
            </div>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              Browse campus resources and manage your booking requests.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#86EFAC] ${loading ? 'animate-spin' : ''}`}
            />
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
            className="ml-auto text-red-500 hover:text-red-700"
            aria-label="Dismiss error"
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 text-sm font-bold text-[#15803D]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="ml-auto text-[#15803D] hover:text-[#0A1714]"
            aria-label="Dismiss success"
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#2DD4BF] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]" />
          <div className="mt-1 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#52635D]">Available Resources</p>
            <div className="rounded-2xl bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] p-2.5 text-[#0F766E] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <Package className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {resources.length}
          </p>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#FBBF24] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#D97706]" />
          <div className="mt-1 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#52635D]">Pending Requests</p>
            <div className="rounded-2xl bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] p-2.5 text-[#B45309] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {pendingCount}
          </p>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#4ADE80] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#16A34A]" />
          <div className="mt-1 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#52635D]">Approved Bookings</p>
            <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-2.5 text-[#15803D] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {approvedCount}
          </p>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A3E635] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#84CC16] via-[#A3E635] to-[#65A30D]" />
          <div className="mt-1 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#52635D]">Cancelled Bookings</p>
            <div className="rounded-2xl bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] p-2.5 text-[#3F6212] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <XCircle className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {cancelledCount}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E2EBE7] bg-white p-1.5 shadow-[0_2px_10px_rgba(10,23,20,0.03)]">
        <button
          type="button"
          onClick={() => {
            setActiveTab('book')
            setError('')
            setSuccess('')
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all duration-200 ${
            activeTab === 'book'
              ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)]'
              : 'text-[#52635D] hover:bg-[#F0FDF4] hover:text-[#15803D]'
          }`}
        >
          <Plus className="h-4 w-4" />
          New Booking
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('history')
            setError('')
            setSuccess('')
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all duration-200 ${
            activeTab === 'history'
              ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)]'
              : 'text-[#52635D] hover:bg-[#F0FDF4] hover:text-[#15803D]'
          }`}
        >
          <History className="h-4 w-4" />
          My Bookings
        </button>
      </div>

      {loading ? (
        <div className="rounded-3xl border border-[#CBE6D8] bg-white py-16 text-center font-bold text-[#163029] shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin text-[#16A34A]" />
          Loading resource booking information...
        </div>
      ) : activeTab === 'book' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Available resources */}
          <div className="space-y-4 lg:col-span-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#0A1714]">
                Available Resources
              </h2>
              <p className="text-sm text-[#5F706A]">
                Select a resource to request a booking.
              </p>
            </div>

            {resources.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#CBE6D8] bg-white p-8 text-center">
                <Package className="mx-auto h-8 w-8 text-[#86EFAC]" />
                <p className="mt-3 font-extrabold text-[#0A1714]">
                  No resources available
                </p>
                <p className="mt-1 text-sm text-[#5F706A]">
                  Please check again later.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {resources.map((resource) => {
                  const selected =
                    String(form.resource_id) === String(resource.resource_id)

                  return (
                    <button
                      key={resource.resource_id}
                      type="button"
                      onClick={() =>
                        setForm((previous) => ({
                          ...previous,
                          resource_id: String(resource.resource_id),
                        }))
                      }
                      className={`w-full rounded-3xl border bg-white p-4 text-left transition-all duration-200 ${
                        selected
                          ? 'border-[#22C55E] bg-[#F0FDF4]/50 ring-4 ring-[#22C55E]/15 shadow-[0_10px_24px_-10px_rgba(34,197,94,0.2)]'
                          : 'border-[#E2EBE7] hover:-translate-y-0.5 hover:border-[#86EFAC] hover:bg-[#F7FCF9]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`rounded-2xl p-3 ${
                              selected
                                ? 'bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white'
                                : 'bg-[#DCFCE7] text-[#15803D]'
                            }`}
                          >
                            <Package className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-[#0A1714]">
                              {resource.resource_name}
                            </h3>
                            <p className="text-xs font-semibold text-[#5F706A]">
                              {resource.resource_type}
                            </p>
                          </div>
                        </div>

                        {selected && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />
                        )}
                      </div>

                      {resource.description && (
                        <p className="mt-3 text-sm text-[#52635D]">
                          {resource.description}
                        </p>
                      )}

                      <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#697D76]">
                        <Building2 className="h-4 w-4 text-[#16A34A]" />
                        {resource.building_name || 'Campus resource'}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Booking form */}
          <div className="lg:col-span-3">
            <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:p-6">
              <h2 className="text-lg font-extrabold text-[#0A1714]">
                Submit Booking Request
              </h2>
              <p className="mt-1 text-sm text-[#5F706A]">
                Select your preferred date and time.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#52635D]">
                    Selected Resource *
                  </label>
                  <select
                    name="resource_id"
                    value={form.resource_id}
                    onChange={handleChange}
                    required
                    className={controlClass}
                  >
                    <option value="">Choose a resource</option>
                    {resources.map((resource) => (
                      <option
                        key={resource.resource_id}
                        value={resource.resource_id}
                      >
                        {resource.resource_name} — {resource.resource_type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#52635D]">
                    Booking Date *
                  </label>
                  <div className="relative">
                    <CalendarDays className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#16A34A]" />
                    <input
                      type="date"
                      name="booking_date"
                      value={form.booking_date}
                      min={today}
                      onChange={handleChange}
                      required
                      className={`${controlClass} pl-10`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#52635D]">
                      Start Time *
                    </label>
                    <div className="relative">
                      <Clock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#16A34A]" />
                      <input
                        type="time"
                        name="start_time"
                        value={form.start_time}
                        onChange={handleChange}
                        required
                        className={`${controlClass} pl-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#52635D]">
                      End Time *
                    </label>
                    <div className="relative">
                      <Clock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#16A34A]" />
                      <input
                        type="time"
                        name="end_time"
                        value={form.end_time}
                        min={form.start_time || undefined}
                        onChange={handleChange}
                        required
                        className={`${controlClass} pl-10`}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#52635D]">
                    Booking Priority
                  </label>
                  <select
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                    className={controlClass}
                  >
                    <option value={1}>1 — Highest</option>
                    <option value={2}>2 — High</option>
                    <option value={3}>3 — Normal</option>
                    <option value={4}>4 — Low</option>
                    <option value={5}>5 — Lowest</option>
                  </select>
                  <p className="mt-1.5 text-xs font-medium text-[#697D76]">
                    Priority is recorded with your request. Approval is handled by the administrator.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-sm font-medium text-[#163029]">
                  Your request will initially have Pending status. The resource
                  is reserved for that time slot while the request is pending.
                </div>

                <button
                  type="submit"
                  disabled={submitting || resources.length === 0}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Submit Booking Request
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        /* Booking history */
        <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-[#0A1714]">
              My Booking History
            </h2>
            <p className="mt-1 text-sm text-[#5F706A]">
              Review and manage your resource booking requests.
            </p>
          </div>

          {bookings.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <History className="mx-auto h-9 w-9 text-[#86EFAC]" />
              <p className="mt-3 font-extrabold text-[#0A1714]">
                No bookings found
              </p>
              <p className="mt-1 text-sm text-[#5F706A]">
                Your booking requests will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E7EFEA]">
                <thead>
                  <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA]">
                    {[
                      'Resource',
                      'Date',
                      'Time',
                      'Priority',
                      'Status',
                      'Action',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-4 text-left text-[11px] font-bold uppercase tracking-wider text-[#163029]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E7EFEA] bg-white">
                  {bookings.map((booking) => (
                    <tr
                      key={booking.booking_id}
                      className="transition-colors hover:bg-[#F7FCF9]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#0A1714]">
                          {booking.resource_name}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-[#5F706A]">
                          {booking.resource_type}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-[#52635D]">
                        {formatDate(booking.booking_date)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-[#52635D]">
                        {formatTime(booking.start_time)} –{' '}
                        {formatTime(booking.end_time)}
                      </td>

                      <td className="px-5 py-4 text-sm font-bold text-[#0A1714]">
                        {booking.priority}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                            statusStyles[booking.booking_status] ||
                            'border border-[#E2EBE7] bg-[#F8FBF9] text-[#52635D]'
                          }`}
                        >
                          {booking.booking_status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {['Pending', 'Approved'].includes(
                          booking.booking_status
                        ) ? (
                          <button
                            type="button"
                            onClick={() => handleCancel(booking.booking_id)}
                            disabled={cancellingId === booking.booking_id}
                            className="text-sm font-bold text-red-600 transition hover:text-red-800 disabled:opacity-50"
                          >
                            {cancellingId === booking.booking_id
                              ? 'Cancelling...'
                              : 'Cancel'}
                          </button>
                        ) : (
                          <span className="text-sm font-semibold text-[#8FA39C]">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default ResourceBookings