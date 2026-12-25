import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Plus,
  Search,
  CalendarDays,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  BookOpen,
  Sparkles,
} from 'lucide-react'

import {
  getSemesters,
  createSemester,
  updateSemester,
  deleteSemester,
} from '../../services/semesterService'


const EMPTY_FORM = {
  academic_year: '',
  semester: '',
  start_date: '',
  end_date: '',
  status: 'Planned',
}

const inputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'


const formatDate = (value) => {
  if (!value) return '—'

  return new Date(`${value}T00:00:00`).toLocaleDateString(
    'en-IN',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }
  )
}


function Modal({ title, onClose, children }) {
  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
        <div
          ref={headerRef}
          onMouseMove={handleHeaderMouseMove}
          onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
          className="sticky top-0 z-10 overflow-hidden border-b border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] px-6 py-4 text-white"
        >
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(360px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              {title}
            </h2>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-xl p-2 text-[#A7BDB5] transition-all hover:rotate-90 hover:bg-white/10 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  )
}


function FormField({ label, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
        {label}
      </label>
      {children}
    </div>
  )
}


function SemesterForm({
  initialData,
  onSubmit,
  onCancel,
  loading,
}) {
  const [form, setForm] = useState(
    initialData || EMPTY_FORM
  )

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    if (form.end_date < form.start_date) {
      return
    }

    onSubmit({
      ...form,
      semester: Number(form.semester),
      academic_year: form.academic_year.trim(),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Academic Year">
          <input
            name="academic_year"
            value={form.academic_year}
            onChange={handleChange}
            className={inputClass}
            placeholder="e.g. 2026-27"
            minLength={4}
            maxLength={15}
            required
          />
        </FormField>

        <FormField label="Semester Number">
          <select
            name="semester"
            value={form.semester}
            onChange={handleChange}
            className={inputClass}
            required
          >
            <option value="">Select semester</option>

            {Array.from(
              { length: 20 },
              (_, index) => index + 1
            ).map((semester) => (
              <option key={semester} value={semester}>
                Semester {semester}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Semester Start Date">
          <input
            type="date"
            name="start_date"
            value={form.start_date}
            onChange={handleChange}
            className={inputClass}
            required
          />
        </FormField>

        <FormField label="Semester End Date">
          <input
            type="date"
            name="end_date"
            value={form.end_date}
            onChange={handleChange}
            min={form.start_date || undefined}
            className={inputClass}
            required
          />
        </FormField>
      </div>

      <FormField label="Semester Status">
        <select
          name="status"
          value={form.status}
          onChange={handleChange}
          className={inputClass}
          required
        >
          <option value="Planned">Planned</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
        </select>
      </FormField>

      {form.start_date && form.end_date && form.end_date < form.start_date && (
        <p className="text-sm font-semibold text-red-600">
          End date cannot be earlier than start date.
        </p>
      )}

      <div className="rounded-2xl border border-[#99F6E4] bg-[#F0FDFA] p-3.5 text-sm font-medium text-[#0F766E]">
        Semester dates define the academic period used by timetable
        management. Select the actual dates for this semester.
      </div>

      <div className="flex justify-end gap-3 border-t border-dashed border-[#DCE7E2] pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={
            loading ||
            !form.academic_year.trim() ||
            !form.semester ||
            !form.start_date ||
            !form.end_date ||
            form.end_date < form.start_date
          }
          className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Semester'}
        </button>
      </div>
    </form>
  )
}


export default function SemesterManagement() {
  const [semesters, setSemesters] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [search, setSearch] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [modal, setModal] = useState('')
  const [selectedSemester, setSelectedSemester] = useState(null)
  const [formData, setFormData] = useState(null)

  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }


  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getSemesters()
      setSemesters(response.semesters || [])
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load semester information.'
      )
    } finally {
      setLoading(false)
    }
  }


  useEffect(() => {
    loadData()
  }, [])


  const showSuccess = (message) => {
    setSuccess(message)
    setError('')
  }


  const closeModal = () => {
    setModal('')
    setSelectedSemester(null)
    setFormData(null)
  }


  const academicYears = useMemo(() => {
    return [
      ...new Set(
        semesters.map((item) => item.academic_year)
      ),
    ].sort().reverse()
  }, [semesters])


  const filteredSemesters = useMemo(() => {
    return semesters.filter((item) => {
      const searchValue = search.toLowerCase()

      const matchesSearch =
        item.academic_year?.toLowerCase().includes(searchValue) ||
        String(item.semester).includes(searchValue)

      const matchesYear =
        !yearFilter || item.academic_year === yearFilter

      const matchesStatus =
        !statusFilter || item.status === statusFilter

      return matchesSearch && matchesYear && matchesStatus
    })
  }, [semesters, search, yearFilter, statusFilter])


  const stats = useMemo(() => ({
    total: semesters.length,

    active: semesters.filter(
      (item) => item.status === 'Active'
    ).length,

    planned: semesters.filter(
      (item) => item.status === 'Planned'
    ).length,

    completed: semesters.filter(
      (item) => item.status === 'Completed'
    ).length,
  }), [semesters])


  const handleCreate = async (data) => {
    setSaving(true)
    setError('')

    try {
      await createSemester(data)

      closeModal()
      showSuccess('Semester created successfully.')

      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to create semester.'
      )
    } finally {
      setSaving(false)
    }
  }


  const openEdit = (semester) => {
    setSelectedSemester(semester)

    setFormData({
      academic_year: semester.academic_year,
      semester: String(semester.semester),
      start_date: semester.start_date,
      end_date: semester.end_date,
      status: semester.status,
    })

    setModal('edit')
  }


  const handleUpdate = async (data) => {
    if (!selectedSemester) return

    setSaving(true)
    setError('')

    try {
      await updateSemester(
        selectedSemester.semester_id,
        data
      )

      closeModal()
      showSuccess('Semester updated successfully.')

      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to update semester.'
      )
    } finally {
      setSaving(false)
    }
  }


  const handleDelete = async (semester) => {
    const confirmed = window.confirm(
      `Delete Semester ${semester.semester} (${semester.academic_year})?`
    )

    if (!confirmed) return

    setError('')

    try {
      await deleteSemester(semester.semester_id)

      showSuccess('Semester deleted successfully.')

      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to delete semester.'
      )
    }
  }


  const getStatusStyle = (status) => {
    switch (status) {
      case 'Active':
        return 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'

      case 'Completed':
        return 'border border-[#CBE6D8] bg-[#F2F6F4] text-[#52635D]'

      default:
        return 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
    }
  }

  const statCards = [
    {
      label: 'Total Semesters',
      value: stats.total,
      icon: BookOpen,
      color: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
      badge: 'Registry',
      badgeClass: 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
    },
    {
      label: 'Active Semesters',
      value: stats.active,
      icon: CheckCircle,
      color: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
      badge: 'In Session',
      badgeClass: 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
    },
    {
      label: 'Planned Semesters',
      value: stats.planned,
      icon: Clock,
      color: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hoverBorder: 'hover:border-[#FBBF24]',
      badge: 'Upcoming',
      badgeClass: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
    },
    {
      label: 'Completed Semesters',
      value: stats.completed,
      icon: CalendarDays,
      color: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
      badge: 'Archived',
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

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Academic Calendar
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Semester Management
            </h1>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              Configure academic semesters, dates and their status.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => {
                setFormData(null)
                setSelectedSemester(null)
                setModal('add')
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
            >
              <Plus size={18} />
              Add Semester
            </button>
          </div>
        </div>
      </div>


      {/* Notifications */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="ml-auto rounded-lg p-1 hover:bg-red-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 text-sm font-semibold text-[#15803D]"
        >
          <CheckCircle size={18} className="shrink-0 text-[#16A34A]" />
          <span>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Dismiss notification"
            className="ml-auto rounded-lg p-1 hover:bg-[#DCFCE7]"
          >
            <X size={16} />
          </button>
        </div>
      )}


      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon

          return (
            <div
              key={item.label}
              className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${item.hoverBorder}`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${item.ribbon}`}
              />

              <div className="mt-1 flex items-start justify-between">
                <div>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${item.badgeClass}`}
                  >
                    {item.badge}
                  </span>

                  <p className="mt-2.5 text-sm font-semibold text-[#52635D]">
                    {item.label}
                  </p>

                  <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A1714]">
                    {item.value}
                  </p>
                </div>

                <div
                  className={`rounded-2xl p-3.5 shadow-2xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${item.color}`}
                >
                  <Icon size={23} strokeWidth={2} />
                </div>
              </div>
            </div>
          )
        })}
      </div>


      {/* Filters */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

          <div className="group relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search academic year or semester..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={yearFilter}
            onChange={(event) => setYearFilter(event.target.value)}
            className={inputClass}
          >
            <option value="">All academic years</option>

            {academicYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={inputClass}
          >
            <option value="">All statuses</option>
            <option value="Planned">Planned</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
          </select>

        </div>
      </div>


      {/* Semester Table */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">

        <div className="flex items-center justify-between border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 px-5 py-4">
          <div>
            <h2 className="font-extrabold text-[#0A1714]">
              Academic Semesters
            </h2>

            <p className="mt-0.5 text-xs font-medium text-[#5F706A]">
              {filteredSemesters.length} semester(s) found
            </p>
          </div>
        </div>


        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm font-medium text-[#5F706A]">
            <RefreshCw size={18} className="animate-spin text-[#16A34A]" />
            Loading semesters...
          </div>
        ) : filteredSemesters.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
              <CalendarDays size={28} />
            </div>

            <h3 className="mt-3 font-bold text-[#0A1714]">
              No semesters found
            </h3>

            <p className="mt-1 text-sm text-[#5F706A]">
              Add a semester or adjust your filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">

              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-5 py-3.5">
                    Semester
                  </th>

                  <th className="px-5 py-3.5">
                    Academic Year
                  </th>

                  <th className="px-5 py-3.5">
                    Start Date
                  </th>

                  <th className="px-5 py-3.5">
                    End Date
                  </th>

                  <th className="px-5 py-3.5">
                    Status
                  </th>

                  <th className="px-5 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>


              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredSemesters.map((item) => (
                  <tr
                    key={item.semester_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >

                    <td className="px-5 py-4">
                      <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                        Semester {item.semester}
                      </p>

                      <p className="mt-1 text-xs text-[#697D76]">
                        ID: {item.semester_id}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm font-bold text-[#163029]">
                      {item.academic_year}
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-[#52635D]">
                      {formatDate(item.start_date)}
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-[#52635D]">
                      {formatDate(item.end_date)}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(item.status)}`}>
                        {item.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">

                        <button
                          type="button"
                          title="Edit semester"
                          onClick={() => openEdit(item)}
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          title="Delete semester"
                          onClick={() => handleDelete(item)}
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>


      {/* Create Semester Modal */}
      {modal === 'add' && (
        <Modal
          title="Add Academic Semester"
          onClose={closeModal}
        >
          <SemesterForm
            onSubmit={handleCreate}
            onCancel={closeModal}
            loading={saving}
          />
        </Modal>
      )}


      {/* Edit Semester Modal */}
      {modal === 'edit' && (
        <Modal
          title="Edit Academic Semester"
          onClose={closeModal}
        >
          <SemesterForm
            initialData={formData}
            onSubmit={handleUpdate}
            onCancel={closeModal}
            loading={saving}
          />
        </Modal>
      )}

    </div>
  )
}