import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Pencil,
  Trash2,
  Eye,
  X,
  Copy,
  Check,
  Mail,
  Phone,
  Building2,
  BookOpen,
  RefreshCw,
  AlertCircle,
  Sparkles,
} from 'lucide-react'

import {
  getFaculty,
  getFacultyDepartments,
  createFaculty,
  updateFaculty,
  deleteFaculty,
} from '../../services/facultyService'

const emptyForm = {
  employee_id: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  designation: '',
  department_id: '',
}

function Modal({ title, onClose, children, size = 'max-w-xl' }) {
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
      <div
        className={`w-full ${size} max-h-[90vh] overflow-y-auto rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]`}
      >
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
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

function FacultyForm({ initialData, departments, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState(initialData || emptyForm)
  const [error, setError] = useState('')

  const completionCount = useMemo(() => {
    const requiredValues = [
      form.employee_id,
      form.first_name,
      form.email,
      form.designation,
      form.department_id,
    ]
    return requiredValues.filter((val) => String(val || '').trim().length > 0).length
  }, [form])

  const completionPct = Math.round((completionCount / 5) * 100)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (
      !form.employee_id.trim() ||
      !form.first_name.trim() ||
      !form.email.trim() ||
      !form.designation.trim() ||
      !form.department_id
    ) {
      setError('Please fill in all required fields.')
      return
    }

    try {
      await onSubmit({
        ...form,
        employee_id: form.employee_id.trim(),
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim() || null,
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || null,
        designation: form.designation.trim(),
        department_id: Number(form.department_id),
      })
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to save faculty details. Please try again.'
      )
    }
  }

  const inputClass =
    'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

  const labelClass =
    'mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-2xl border border-[#DCEAE3] bg-[#F8FBF9] p-3">
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
          <span className="text-[#163029]">Required Fields Progress</span>
          <span className="text-[#15803D]">
            {completionCount}/5 ({completionPct}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2ECE7]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#14B8A6] transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Employee ID *</label>
          <input
            name="employee_id"
            value={form.employee_id}
            onChange={handleChange}
            placeholder="FAC010"
            className={inputClass}
            required
          />
        </div>

        <div>
          <label className={labelClass}>Designation *</label>
          <input
            name="designation"
            value={form.designation}
            onChange={handleChange}
            placeholder="Assistant Professor"
            className={inputClass}
            required
          />
        </div>

        <div>
          <label className={labelClass}>First Name *</label>
          <input
            name="first_name"
            value={form.first_name}
            onChange={handleChange}
            placeholder="First name"
            className={inputClass}
            required
          />
        </div>

        <div>
          <label className={labelClass}>Last Name</label>
          <input
            name="last_name"
            value={form.last_name || ''}
            onChange={handleChange}
            placeholder="Last name"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Email Address *</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="faculty@campus.edu"
            className={inputClass}
            required
          />
        </div>

        <div>
          <label className={labelClass}>Phone Number</label>
          <input
            name="phone"
            value={form.phone || ''}
            onChange={handleChange}
            placeholder="Phone number"
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label className={labelClass}>Department *</label>
          <select
            name="department_id"
            value={form.department_id}
            onChange={handleChange}
            className={inputClass}
            required
          >
            <option value="">Select department</option>
            {departments.map((department) => (
              <option
                key={department.department_id}
                value={department.department_id}
              >
                {department.department_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex justify-end gap-3 border-t border-dashed border-[#DCE7E2] pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Faculty'}
        </button>
      </div>
    </form>
  )
}

function CredentialModal({ credentials, onClose }) {
  const [copied, setCopied] = useState(false)

  const credentialText = [
    `Employee ID: ${credentials.employee_id}`,
    `Email: ${credentials.email}`,
    `Temporary Password: ${credentials.temporary_password}`,
  ].join('\n')

  const copyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(credentialText)
      setCopied(true)
    } catch {
      alert('Unable to copy automatically. Please copy the credentials manually.')
    }
  }

  return (
    <Modal title="Faculty Account Created" onClose={onClose}>
      <div className="mb-5 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4">
        <div className="mb-1 flex items-center gap-2 font-extrabold text-[#15803D]">
          <Check size={18} />
          Faculty account created successfully
        </div>
        <p className="text-sm text-[#166534]">
          Share these temporary credentials securely with the faculty member.
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
            Employee ID
          </p>
          <p className="mt-1 font-bold text-[#0A1714]">{credentials.employee_id}</p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
            Email
          </p>
          <p className="mt-1 font-bold text-[#0A1714]">{credentials.email}</p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
            Temporary Password
          </p>
          <p className="mt-1 break-all rounded-xl border border-[#CBE6D8] bg-white px-3 py-2 font-mono text-sm font-bold text-[#0F766E]">
            {credentials.temporary_password}
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-sm font-medium text-[#B45309]">
        The faculty member will be required to change this password during the first login.
        This password will not be displayed again.
      </div>

      <div className="mt-5 flex justify-end gap-3">
        <button
          type="button"
          onClick={copyCredentials}
          className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-bold transition ${
            copied
              ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'
              : 'border-[#CBE6D8] bg-white text-[#163029] hover:bg-[#F2F6F4]'
          }`}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? 'Copied' : 'Copy Credentials'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:from-[#4ADE80] hover:to-[#22C55E]"
        >
          Done
        </button>
      </div>
    </Modal>
  )
}

function FacultyDetails({ faculty, onClose, onEdit }) {
  return (
    <Modal title="Faculty Details" onClose={onClose}>
      <div className="mb-5 flex items-center gap-4 rounded-2xl border border-[#CBE6D8] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/70 p-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-xl font-extrabold text-white shadow-sm">
          {faculty.first_name?.charAt(0)}
          {faculty.last_name?.charAt(0)}
        </div>
        <div>
          <h3 className="text-lg font-extrabold text-[#0A1714]">
            {faculty.first_name} {faculty.last_name || ''}
          </h3>
          <p className="text-sm font-semibold text-[#5F706A]">{faculty.employee_id}</p>
          <span
            className={`mt-1.5 inline-flex rounded-full px-3 py-0.5 text-xs font-bold ${
              faculty.is_active
                ? 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'
                : 'border border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {faculty.is_active ? 'Active Account' : 'Inactive Account'}
          </span>
        </div>
      </div>

      <div className="space-y-3.5">
        {[
          { icon: Mail, label: 'Email', value: faculty.email },
          { icon: Phone, label: 'Phone', value: faculty.phone || 'Not provided' },
          { icon: Building2, label: 'Department', value: faculty.department_name },
          { icon: BookOpen, label: 'Designation', value: faculty.designation },
          { icon: BookOpen, label: 'Assigned Courses', value: faculty.total_courses ?? 0 },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-start gap-3 rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-3"
          >
            <item.icon size={18} className="mt-0.5 shrink-0 text-[#16A34A]" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                {item.label}
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#0A1714]">{item.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={() => onEdit(faculty)}
          className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E]"
        >
          <Pencil size={16} />
          Edit Faculty
        </button>
      </div>
    </Modal>
  )
}

export default function FacultyManagement() {
  const [faculty, setFaculty] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [modal, setModal] = useState(null)
  const [selectedFaculty, setSelectedFaculty] = useState(null)
  const [credentials, setCredentials] = useState(null)
  const [pageError, setPageError] = useState('')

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
    setPageError('')

    try {
      const [facultyResponse, departmentResponse] = await Promise.all([
        getFaculty(),
        getFacultyDepartments(),
      ])

      setFaculty(facultyResponse.faculty || [])
      setDepartments(Array.isArray(departmentResponse) ? departmentResponse : [])
    } catch (err) {
      setPageError(
        err.response?.data?.detail ||
          'Unable to load faculty information.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredFaculty = useMemo(() => {
    const term = search.toLowerCase().trim()

    return faculty.filter((member) => {
      const matchesSearch =
        !term ||
        `${member.first_name || ''} ${member.last_name || ''}`.toLowerCase().includes(term) ||
        (member.employee_id || '').toLowerCase().includes(term) ||
        (member.email || '').toLowerCase().includes(term)

      const matchesDepartment =
        departmentFilter === 'all' ||
        String(member.department_id) === String(departmentFilter)

      return matchesSearch && matchesDepartment
    })
  }, [faculty, search, departmentFilter])

  const activeCount = faculty.filter((member) => member.is_active).length
  const totalCourses = faculty.reduce(
    (sum, member) => sum + Number(member.total_courses || 0),
    0
  )

  const openAddModal = () => {
    setSelectedFaculty(null)
    setModal('add')
  }

  const openEditModal = (member) => {
    setSelectedFaculty(member)
    setModal('edit')
  }

  const handleCreate = async (data) => {
    setSaving(true)
    try {
      const result = await createFaculty(data)
      setModal(null)
      await loadData()
      setCredentials(result)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (data) => {
    setSaving(true)
    try {
      await updateFaculty(selectedFaculty.faculty_id, data)
      setModal(null)
      setSelectedFaculty(null)
      await loadData()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (member) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${member.first_name} ${member.last_name || ''} (${member.employee_id})?`
    )

    if (!confirmed) return

    try {
      await deleteFaculty(member.faculty_id)
      await loadData()
    } catch (err) {
      window.alert(
        err.response?.data?.detail ||
          'Unable to delete this faculty member.'
      )
    }
  }

  const statCards = [
    {
      label: 'Total Faculty',
      value: faculty.length,
      icon: Users,
      color: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
      badge: 'Directory',
      badgeStyle: 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]',
    },
    {
      label: 'Active Accounts',
      value: activeCount,
      icon: Check,
      color: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
      badge: 'Verified',
      badgeStyle: 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]',
    },
    {
      label: 'Assigned Courses',
      value: totalCourses,
      icon: BookOpen,
      color: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
      badge: 'Teaching Load',
      badgeStyle: 'bg-[#F7FEE7] text-[#3F6212] border border-[#D9F99D]',
    },
    {
      label: 'Departments',
      value: departments.length,
      icon: Building2,
      color: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hoverBorder: 'hover:border-[#FBBF24]',
      badge: 'Academic Units',
      badgeStyle: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]',
    },
  ]

  return (
    <div className="space-y-6 p-4 pb-8 md:p-6">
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
              Academic Staff Portal
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Faculty Management
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage faculty profiles, departments and login accounts.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
          >
            <UserPlus size={18} />
            Add Faculty
          </button>
        </div>
      </div>

      {pageError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0 text-red-500" />
            <span>{pageError}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="rounded-xl bg-red-100 px-3 py-1 text-xs font-bold text-red-800 transition hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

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
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${item.badgeStyle}`}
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
                  <Icon size={22} strokeWidth={2} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex flex-col gap-3 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-4 md:flex-row">
          <div className="group relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, employee ID or email..."
              className="w-full rounded-2xl border border-[#CBE6D8] bg-white py-2.5 pl-10 pr-3.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:ring-4 focus:ring-[#22C55E]/20"
            />
          </div>

          <div className="group relative md:w-64">
            <Filter
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full appearance-none rounded-2xl border border-[#CBE6D8] bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-[#0A1714] outline-none transition-all focus:border-[#22C55E] focus:ring-4 focus:ring-[#22C55E]/20"
            >
              <option value="all">All Departments</option>
              {departments.map((department) => (
                <option
                  key={department.department_id}
                  value={department.department_id}
                >
                  {department.department_name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#163029] transition hover:bg-[#F0FDF4]"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin text-[#16A34A]' : ''} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
              <tr>
                <th className="px-5 py-3.5">Faculty Member</th>
                <th className="px-5 py-3.5">Employee ID</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Designation</th>
                <th className="px-5 py-3.5">Courses</th>
                <th className="px-5 py-3.5">Account</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E7EFEA]">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center text-sm font-medium text-[#5F706A]">
                    Loading faculty members...
                  </td>
                </tr>
              ) : filteredFaculty.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center">
                    <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
                      <Users size={28} />
                    </div>
                    <p className="font-bold text-[#0A1714]">No faculty members found</p>
                    <p className="mt-1 text-sm text-[#5F706A]">
                      Try changing your search or department filter.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredFaculty.map((member) => (
                  <tr
                    key={member.faculty_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-sm font-extrabold text-[#15803D]">
                          {member.first_name?.charAt(0)}
                          {member.last_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                            {member.first_name} {member.last_name || ''}
                          </p>
                          <p className="text-xs text-[#697D76]">{member.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg border border-[#CBE6D8] bg-[#F8FBF9] px-2.5 py-1 font-mono text-xs font-bold text-[#163029]">
                        {member.employee_id}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-[#52635D]">
                      {member.department_name}
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-[#52635D]">
                      {member.designation}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-bold text-[#0F766E]">
                        {member.total_courses ?? 0}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          member.is_active
                            ? 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'
                            : 'border border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {member.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          title="View details"
                          onClick={() => {
                            setSelectedFaculty(member)
                            setModal('view')
                          }}
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={17} />
                        </button>
                        <button
                          type="button"
                          title="Edit faculty"
                          onClick={() => openEditModal(member)}
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          type="button"
                          title="Delete faculty"
                          onClick={() => handleDelete(member)}
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#E7EFEA] bg-[#F8FBF9] px-5 py-3 text-xs font-semibold text-[#5F706A]">
          Showing {filteredFaculty.length} of {faculty.length} faculty members
        </div>
      </div>

      {modal === 'add' && (
        <Modal title="Add New Faculty" onClose={() => setModal(null)}>
          <FacultyForm
            initialData={emptyForm}
            departments={departments}
            onSubmit={handleCreate}
            onCancel={() => setModal(null)}
            saving={saving}
          />
        </Modal>
      )}

      {modal === 'edit' && selectedFaculty && (
        <Modal title="Edit Faculty Details" onClose={() => setModal(null)}>
          <FacultyForm
            initialData={{
              employee_id: selectedFaculty.employee_id || '',
              first_name: selectedFaculty.first_name || '',
              last_name: selectedFaculty.last_name || '',
              email: selectedFaculty.email || '',
              phone: selectedFaculty.phone || '',
              designation: selectedFaculty.designation || '',
              department_id: String(selectedFaculty.department_id || ''),
            }}
            departments={departments}
            onSubmit={handleUpdate}
            onCancel={() => setModal(null)}
            saving={saving}
          />
        </Modal>
      )}

      {modal === 'view' && selectedFaculty && (
        <FacultyDetails
          faculty={selectedFaculty}
          onClose={() => setModal(null)}
          onEdit={openEditModal}
        />
      )}

      {credentials && (
        <CredentialModal
          credentials={credentials}
          onClose={() => setCredentials(null)}
        />
      )}
    </div>
  )
}