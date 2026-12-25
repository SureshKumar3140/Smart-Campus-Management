import { useEffect, useState, useRef } from 'react'
import {
  FileText,
  CheckCircle,
  XCircle,
  RefreshCw,
  Loader2,
  AlertCircle,
  Search,
  Clock,
  Eye,
  Copy,
  KeyRound,
  GraduationCap,
  Check,
  Sparkles,
  X,
} from 'lucide-react'

import {
  getApplications,
  approveApplication,
  rejectApplication,
} from '../../services/applicationService'

import {
  orderPendingApplications,
} from '../../utils/applicationPriorityQueue'

function Applications() {
  const [applications, setApplications] = useState([])
  const [status, setStatus] = useState('Pending')
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [rejectingId, setRejectingId] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [selectedApplication, setSelectedApplication] = useState(null)

  // Temporary credentials returned after approval
  const [approvedCredentials, setApprovedCredentials] = useState(null)
  const [copied, setCopied] = useState(false)

  // Cursor-tracking spotlight for deep forest-pine header
  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  // --------------------------------------------------
  // LOAD APPLICATIONS
  // --------------------------------------------------

  const loadApplications = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getApplications(status)
      setApplications(data)
    } catch (err) {
      setError(
        err.response?.data?.detail?.message ||
        err.response?.data?.detail ||
        'Failed to load applications.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApplications()
  }, [status])

  // --------------------------------------------------
  // PRIORITY QUEUE - BINARY MIN HEAP
  // --------------------------------------------------

  // Pending applications are ordered using the Min-Heap.
  // Earliest application_date gets the highest priority.
  const prioritizedApplications =
    status === 'Pending'
      ? orderPendingApplications(applications)
      : applications

  // Store priority positions before applying search.
  const priorityPositions = new Map(
    prioritizedApplications.map((app, index) => [
      app.application_id,
      index + 1,
    ])
  )

  // --------------------------------------------------
  // APPROVE APPLICATION
  // --------------------------------------------------

  const handleApprove = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to approve this application?'
    )

    if (!confirmed) return

    try {
      setProcessingId(id)
      setCopied(false)

      const response = await approveApplication(id)

      setApprovedCredentials(response)

      await loadApplications()
    } catch (err) {
      alert(
        err.response?.data?.detail?.message ||
        err.response?.data?.detail ||
        'Failed to approve application.'
      )
    } finally {
      setProcessingId(null)
    }
  }

  // --------------------------------------------------
  // COPY STUDENT CREDENTIALS
  // --------------------------------------------------

  const handleCopyCredentials = async () => {
    if (!approvedCredentials) return

    const credentials = [
      'Smart Campus - Student Account',
      `Email: ${approvedCredentials.email}`,
      `Registration Number: ${approvedCredentials.registration_number}`,
      `Temporary Password: ${approvedCredentials.temporary_password}`,
      '',
      'Please log in and change your temporary password immediately.',
    ].join('\n')

    try {
      await navigator.clipboard.writeText(credentials)
      setCopied(true)
    } catch {
      alert('Unable to copy automatically. Please copy the credentials manually.')
    }
  }

  // --------------------------------------------------
  // REJECT APPLICATION
  // --------------------------------------------------

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      alert('Please enter a rejection reason.')
      return
    }

    try {
      setProcessingId(rejectingId)

      await rejectApplication(rejectingId, rejectionReason)

      alert('Application rejected successfully.')

      setRejectingId(null)
      setRejectionReason('')

      await loadApplications()
    } catch (err) {
      alert(
        err.response?.data?.detail?.message ||
        err.response?.data?.detail ||
        'Failed to reject application.'
      )
    } finally {
      setProcessingId(null)
    }
  }

  // --------------------------------------------------
  // SEARCH APPLICATIONS
  // --------------------------------------------------

  const filteredApplications = prioritizedApplications.filter((app) => {
    const fullName =
      `${app.first_name} ${app.last_name || ''}`.toLowerCase()

    const searchTerm = search.toLowerCase().trim()

    return (
      fullName.includes(searchTerm) ||
      app.email?.toLowerCase().includes(searchTerm)
    )
  })

  // --------------------------------------------------
  // STATUS STYLING
  // --------------------------------------------------

  const getStatusStyle = (value) => {
    switch (value) {
      case 'Pending':
        return 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
      case 'Approved':
        return 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'
      case 'Declined':
        return 'border border-red-200 bg-red-50 text-red-700'
      default:
        return 'border border-[#DCE7E2] bg-[#F4F8F6] text-[#163029]'
    }
  }

  const formatDateTime = (value) => {
    if (!value) return 'Not available'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
      return 'Not available'
    }

    return date.toLocaleString()
  }

  const statusOptions = [
    { label: 'Pending', value: 'Pending', icon: Clock },
    { label: 'Approved', value: 'Approved', icon: CheckCircle },
    { label: 'Declined', value: 'Declined', icon: XCircle },
    { label: 'All Applications', value: 'All', icon: FileText },
  ]

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="space-y-6 pb-8">
      {/* Deep Forest Pine Header Banner */}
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
              Admissions Queue
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Student Applications
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              Review and manage student admission applications.
            </p>
          </div>

          <button
            onClick={loadApplications}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-60"
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#4ADE80]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#16A34A]" />
          <span className="inline-block rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[10px] font-bold text-[#15803D]">
            Queue Count
          </span>
          <p className="mt-2.5 text-sm font-semibold text-[#52635D]">
            {status === 'All'
              ? 'Total Applications'
              : `${status} Applications`}
          </p>

          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {applications.length}
          </h2>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#2DD4BF]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]" />
          <span className="inline-block rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
            Filtered View
          </span>
          <p className="mt-2.5 text-sm font-semibold text-[#52635D]">
            Displayed Applications
          </p>

          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {filteredApplications.length}
          </h2>
        </div>
      </div>

      {/* Status Filters */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#163029]">
          Filter by Application Status
        </h2>

        <div className="flex flex-wrap gap-2">
          {statusOptions.map((option) => {
            const Icon = option.icon
            const isActive = status === option.value

            return (
              <button
                key={option.value}
                onClick={() => setStatus(option.value)}
                className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold transition-all duration-200 active:scale-95 ${
                  isActive
                    ? '-translate-y-0.5 bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.35)]'
                    : 'border border-[#E2EBE7] bg-[#F4F8F6] text-[#52635D] hover:-translate-y-0.5 hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]'
                }`}
              >
                <Icon size={16} />
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Search */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="group relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-3 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
          />

          <input
            type="text"
            placeholder="Search by applicant name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-2.5 pl-10 pr-9 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3 top-2.5 rounded-lg p-1 text-[#697D76] hover:bg-[#DCFCE7] hover:text-[#0A1714]"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="shrink-0 text-red-500" />
          {error}
        </div>
      )}

      {/* Applications Table */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5">
          <h2 className="font-extrabold text-[#0A1714]">
            {status === 'All'
              ? 'All Admission Applications'
              : `${status} Admission Applications`}
          </h2>

          {status === 'Pending' && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-xs font-semibold text-[#0F766E]">
              <Clock size={14} className="text-[#14B8A6]" />
              <span>
                FCFS Priority Queue: Earliest submitted applications are displayed first.
              </span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm font-medium text-[#15803D]">
            <Loader2 className="animate-spin text-[#16A34A]" />
            Loading applications...
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
              <FileText size={30} />
            </div>

            <p className="font-bold text-[#0A1714]">
              No applications found
            </p>

            <p className="mt-1 text-sm text-[#5F706A]">
              There are no applications matching this filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-5 py-4">Applicant</th>
                  <th className="px-5 py-4">Department / Program</th>
                  <th className="px-5 py-4">Submitted On</th>

                  {status === 'Pending' && (
                    <th className="px-5 py-4">Priority</th>
                  )}

                  <th className="px-5 py-4">Semester</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredApplications.map((app) => (
                  <tr
                    key={app.application_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    {/* Applicant */}
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                        {app.first_name} {app.last_name}
                      </p>

                      <p className="mt-1 text-xs text-[#52635D]">
                        {app.email}
                      </p>

                      <p className="text-xs text-[#697D76]">
                        {app.phone}
                      </p>
                    </td>

                    {/* Department / Program */}
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#163029]">
                        {app.department_name ||
                          `Department #${app.department_id}`}
                      </p>

                      <p className="mt-1 text-xs text-[#5F706A]">
                        {app.program_name ||
                          `Program #${app.program_id}`}
                      </p>
                    </td>

                    {/* Submission Timestamp */}
                    <td className="whitespace-nowrap px-5 py-4 text-xs font-medium text-[#52635D]">
                      {formatDateTime(app.application_date)}
                    </td>

                    {/* Priority Position */}
                    {status === 'Pending' && (
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center justify-center rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-xs font-extrabold text-[#0F766E]">
                          #{priorityPositions.get(app.application_id)}
                        </span>
                      </td>
                    )}

                    {/* Semester */}
                    <td className="px-5 py-4 font-bold text-[#163029]">
                      {app.current_semester}
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(app.status)}`}
                      >
                        {app.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setSelectedApplication(app)}
                          title="View details"
                          className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={17} />
                        </button>

                        {app.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(app.application_id)}
                              disabled={processingId !== null}
                              title="Approve"
                              className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] p-2 text-[#15803D] transition hover:scale-105 hover:bg-[#DCFCE7] disabled:opacity-50"
                            >
                              {processingId === app.application_id ? (
                                <Loader2 size={17} className="animate-spin" />
                              ) : (
                                <CheckCircle size={17} />
                              )}
                            </button>

                            <button
                              onClick={() => {
                                setRejectingId(app.application_id)
                                setRejectionReason('')
                              }}
                              disabled={processingId !== null}
                              title="Reject"
                              className="rounded-xl border border-red-200 bg-red-50 p-2 text-red-700 transition hover:scale-105 hover:bg-red-100 disabled:opacity-50"
                            >
                              <XCircle size={17} />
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

      {/* Application Details Modal */}
      {selectedApplication && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
            <div className="flex items-center justify-between border-b border-[#E2EBE7] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4] px-6 py-4">
              <h2 className="text-lg font-extrabold text-[#0A1714]">
                Application Details
              </h2>

              <button
                onClick={() => setSelectedApplication(null)}
                aria-label="Close modal"
                className="rounded-xl p-1.5 text-[#52635D] transition hover:rotate-90 hover:bg-[#DCFCE7] hover:text-[#15803D]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3.5 p-6 text-sm">
              <div className="rounded-2xl bg-[#F8FBF9] p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                  Applicant Name
                </p>
                <p className="mt-0.5 font-bold text-[#0A1714]">
                  {selectedApplication.first_name} {selectedApplication.last_name}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#F8FBF9] p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                    Email
                  </p>
                  <p className="mt-0.5 break-all font-medium text-[#163029]">
                    {selectedApplication.email}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F8FBF9] p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                    Phone
                  </p>
                  <p className="mt-0.5 font-medium text-[#163029]">
                    {selectedApplication.phone}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F8FBF9] p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                  Gender
                </p>
                <p className="mt-0.5 font-medium text-[#163029]">
                  {selectedApplication.gender}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F8FBF9] p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                  Department / Program
                </p>
                <p className="mt-0.5 font-semibold text-[#163029]">
                  {selectedApplication.department_name ||
                    `Department #${selectedApplication.department_id}`}
                  {' / '}
                  {selectedApplication.program_name ||
                    `Program #${selectedApplication.program_id}`}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#F8FBF9] p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                    Application Submitted On
                  </p>
                  <p className="mt-0.5 font-medium text-[#163029]">
                    {formatDateTime(selectedApplication.application_date)}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F8FBF9] p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                    Admission Date / Semester
                  </p>
                  <p className="mt-0.5 font-medium text-[#163029]">
                    {selectedApplication.admission_date || 'Not assigned'}
                    {' / '}
                    Semester {selectedApplication.current_semester}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[#F8FBF9] p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                  Application Status
                </p>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(selectedApplication.status)}`}
                >
                  {selectedApplication.status}
                </span>
              </div>

              {selectedApplication.rejection_reason && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5">
                  <p className="font-bold text-red-700">
                    Rejection Reason
                  </p>

                  <p className="mt-1 text-red-600">
                    {selectedApplication.rejection_reason}
                  </p>
                </div>
              )}

              <button
                onClick={() => setSelectedApplication(null)}
                className="mt-2 w-full rounded-2xl border border-[#CBE6D8] bg-[#F4F8F6] py-2.5 text-sm font-bold text-[#163029] transition hover:bg-[#DCFCE7] hover:text-[#15803D]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {rejectingId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#CBE6D8] bg-white p-6 shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
            <h2 className="text-lg font-extrabold text-[#0A1714]">
              Reject Application
            </h2>

            <p className="mt-1 text-sm text-[#52635D]">
              Please provide a reason for rejecting this application.
            </p>

            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
              placeholder="Enter rejection reason..."
              className="mt-4 w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] p-3 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
            />

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => {
                  setRejectingId(null)
                  setRejectionReason('')
                }}
                disabled={processingId !== null}
                className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
              >
                Cancel
              </button>

              <button
                onClick={handleReject}
                disabled={processingId !== null}
                className="rounded-2xl bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50"
              >
                {processingId === rejectingId
                  ? 'Rejecting...'
                  : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approval Credentials Modal */}
      {approvedCredentials && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0A1714]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#86EFAC] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.45)]">
            <div className="bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-6 text-center text-white">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4ADE80] via-[#22C55E] to-[#16A34A] text-white shadow-lg shadow-[#22C55E]/35">
                <CheckCircle size={30} />
              </div>

              <h2 className="text-xl font-extrabold">
                Application Approved!
              </h2>

              <p className="mt-1 text-sm text-[#86EFAC]">
                Student account created successfully.
              </p>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex items-center gap-3 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5">
                <GraduationCap className="text-[#15803D]" size={22} />

                <div>
                  <p className="text-xs font-bold text-[#15803D]">
                    Student Registration
                  </p>

                  <p className="font-extrabold text-[#0A1714]">
                    {approvedCredentials.registration_number}
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[#697D76]">
                  Login Email
                </p>

                <div className="break-all rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-3 text-sm font-semibold text-[#0A1714]">
                  {approvedCredentials.email}
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center gap-1.5">
                  <KeyRound size={15} className="text-[#0F766E]" />

                  <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                    Temporary Password
                  </p>
                </div>

                <div className="break-all rounded-2xl border border-[#99F6E4] bg-[#F0FDFA] px-3.5 py-3 font-mono text-sm font-bold text-[#0F766E]">
                  {approvedCredentials.temporary_password}
                </div>
              </div>

              <div className="rounded-2xl border border-[#FBBF24] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]/60 p-3.5">
                <p className="text-sm font-bold text-[#92400E]">
                  Important
                </p>

                <p className="mt-1 text-xs leading-5 text-[#B45309]">
                  Share these credentials securely with the student. They must change their temporary password immediately after their first login.
                </p>
              </div>

              <button
                onClick={handleCopyCredentials}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(22,163,74,0.35)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
              >
                {copied ? (
                  <>
                    <Check size={18} />
                    Credentials Copied
                  </>
                ) : (
                  <>
                    <Copy size={18} />
                    Copy All Credentials
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  setApprovedCredentials(null)
                  setCopied(false)
                }}
                className="w-full rounded-2xl py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4] hover:text-[#0A1714]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Applications