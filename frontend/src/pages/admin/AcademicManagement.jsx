import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Building2,
  GraduationCap,
  Users,
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  X,
  RefreshCw,
  AlertCircle,
  Layers,
  Clock,
  Sparkles,
} from 'lucide-react'

import {
  getDepartments,
  getPrograms,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  createProgram,
  updateProgram,
  deleteProgram,
} from '../../services/academicService'

const emptyDepartment = {
  department_name: '',
  department_code: '',
}

const emptyProgram = {
  program_name: '',
  program_code: '',
  program_level: 'UG',
  duration_years: 4,
  department_id: '',
}

function Modal({ title, onClose, children, size = 'max-w-xl' }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
      <div
        className={`w-full ${size} max-h-[90vh] overflow-y-auto rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2EBE7] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4] px-6 py-4">
          <h2 className="text-lg font-extrabold tracking-tight text-[#0A1714]">
            {title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-2 text-[#52635D] transition-all hover:rotate-90 hover:bg-[#DCFCE7] hover:text-[#15803D]"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
        {label}
      </label>
      {children}
    </div>
  )
}

const inputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-4 py-3 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

function DepartmentForm({ initialData, onSubmit, onClose, loading }) {
  const [form, setForm] = useState(initialData || emptyDepartment)

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      department_name: form.department_name.trim(),
      department_code: form.department_code.trim().toUpperCase(),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="Department Name">
        <input
          className={inputClass}
          value={form.department_name}
          onChange={(e) =>
            setForm({ ...form, department_name: e.target.value })
          }
          placeholder="e.g. Computer Science and Engineering"
          required
          minLength={2}
          maxLength={100}
        />
      </Field>

      <Field label="Department Code">
        <input
          className={inputClass}
          value={form.department_code}
          onChange={(e) =>
            setForm({ ...form, department_code: e.target.value.toUpperCase() })
          }
          placeholder="e.g. CSE"
          required
          minLength={2}
          maxLength={20}
        />
      </Field>

      <div className="flex justify-end gap-3 pt-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl border border-[#CBE6D8] bg-white px-5 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4] hover:text-[#0A1714]"
        >
          Cancel
        </button>
        <button
          disabled={loading}
          className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Department'}
        </button>
      </div>
    </form>
  )
}

function ProgramForm({ initialData, departments, onSubmit, onClose, loading }) {
  const [form, setForm] = useState(initialData || emptyProgram)

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      program_name: form.program_name.trim(),
      program_code: form.program_code.trim().toUpperCase(),
      program_level: form.program_level,
      duration_years: Number(form.duration_years),
      department_id: Number(form.department_id),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Program Name">
        <input
          className={inputClass}
          value={form.program_name}
          onChange={(e) => setForm({ ...form, program_name: e.target.value })}
          placeholder="e.g. B.Tech Computer Science Engineering"
          required
          minLength={2}
          maxLength={150}
        />
      </Field>

      <Field label="Program Code">
        <input
          className={inputClass}
          value={form.program_code}
          onChange={(e) =>
            setForm({ ...form, program_code: e.target.value.toUpperCase() })
          }
          placeholder="e.g. BTECH-CSE"
          required
          minLength={2}
          maxLength={30}
        />
      </Field>

      <Field label="Department">
        <select
          className={inputClass}
          value={form.department_id}
          onChange={(e) => setForm({ ...form, department_id: e.target.value })}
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
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Program Level">
          <select
            className={inputClass}
            value={form.program_level}
            onChange={(e) =>
              setForm({ ...form, program_level: e.target.value })
            }
          >
            <option value="UG">Undergraduate (UG)</option>
            <option value="PG">Postgraduate (PG)</option>
          </select>
        </Field>

        <Field label="Duration (Years)">
          <input
            type="number"
            className={inputClass}
            min="1"
            max="10"
            value={form.duration_years}
            onChange={(e) =>
              setForm({ ...form, duration_years: e.target.value })
            }
            required
          />
        </Field>
      </div>

      <div className="flex justify-end gap-3 pt-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl border border-[#CBE6D8] bg-white px-5 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4] hover:text-[#0A1714]"
        >
          Cancel
        </button>
        <button
          disabled={loading || departments.length === 0}
          className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Program'}
        </button>
      </div>
    </form>
  )
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  ribbon,
  hoverBorder,
  hoverShadow,
  tag,
  tagStyle,
}) {
  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 ${hoverBorder} ${hoverShadow}`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${ribbon} opacity-85 transition-opacity group-hover:opacity-100`}
      />
      <div className="mt-1 flex items-start justify-between">
        <div>
          <span
            className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${tagStyle}`}
          >
            {tag}
          </span>
          <p className="mt-2.5 text-sm font-semibold text-[#52635D]">{title}</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A1714]">
            {value}
          </p>
        </div>
        <div
          className={`rounded-2xl p-3.5 shadow-2xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${color}`}
        >
          <Icon size={22} strokeWidth={2} />
        </div>
      </div>
    </div>
  )
}

export default function AcademicManagement() {
  const [activeTab, setActiveTab] = useState('departments')
  const [departments, setDepartments] = useState([])
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [modal, setModal] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Cursor-tracking spotlight for deep forest-pine header card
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
      const [departmentData, programData] = await Promise.all([
        getDepartments(),
        getPrograms(),
      ])

      setDepartments(departmentData.departments || [])
      setPrograms(programData.programs || [])
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to load academic data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredDepartments = useMemo(() => {
    return departments.filter((department) =>
      `${department.department_name} ${department.department_id}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  }, [departments, search])

  const filteredPrograms = useMemo(() => {
    return programs.filter((program) => {
      const matchesSearch =
        `${program.program_name} ${program.program_code} ${program.department_name}`
          .toLowerCase()
          .includes(search.toLowerCase())

      const matchesDepartment =
        departmentFilter === 'all' ||
        String(program.department_id) === departmentFilter

      return matchesSearch && matchesDepartment
    })
  }, [programs, search, departmentFilter])

  const notifySuccess = (message) => {
    setSuccess(message)
    setError('')
    setModal(null)
    setSelectedItem(null)
    window.setTimeout(() => setSuccess(''), 3500)
  }

  const handleSaveDepartment = async (data) => {
    setSaving(true)
    try {
      if (selectedItem) {
        await updateDepartment(selectedItem.department_id, data)
        notifySuccess('Department updated successfully.')
      } else {
        await createDepartment(data)
        notifySuccess('Department created successfully.')
      }
      await loadData()
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to save department.')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveProgram = async (data) => {
    setSaving(true)
    try {
      if (selectedItem) {
        await updateProgram(selectedItem.program_id, data)
        notifySuccess('Program updated successfully.')
      } else {
        await createProgram(data)
        notifySuccess('Program created successfully.')
      }
      await loadData()
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to save program.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedItem) return

    setSaving(true)
    try {
      if (activeTab === 'departments') {
        await deleteDepartment(selectedItem.department_id)
        notifySuccess('Department deleted successfully.')
      } else {
        await deleteProgram(selectedItem.program_id)
        notifySuccess('Program deleted successfully.')
      }
      await loadData()
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to delete record.')
      setModal(null)
    } finally {
      setSaving(false)
    }
  }

  const openCreate = () => {
    setSelectedItem(null)
    setModal(activeTab === 'departments' ? 'createDepartment' : 'createProgram')
  }

  const openEdit = (item) => {
    setSelectedItem(item)

    if (activeTab === 'departments') {
      setModal('editDepartment')
    } else {
      setModal('editProgram')
    }
  }

  const openView = (item) => {
    setSelectedItem(item)
    setModal('view')
  }

  const openDelete = (item) => {
    setSelectedItem(item)
    setModal('delete')
  }

  const totalStudents = departments.reduce(
    (sum, item) => sum + Number(item.total_students || 0),
    0
  )

  const totalFaculty = departments.reduce(
    (sum, item) => sum + Number(item.total_faculty || 0),
    0
  )

  return (
    <div className="space-y-6 pb-8">
      {/* DEEP FOREST PINE HEADER BANNER */}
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
              Curriculum & Units
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Academic Management
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage university departments and academic programs.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={loadData}
              className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:border-[#4ADE80]/50 hover:bg-white/15 active:scale-95"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin text-[#4ADE80]' : ''} />
              Refresh
            </button>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
            >
              <Plus size={18} />
              Add {activeTab === 'departments' ? 'Department' : 'Program'}
            </button>
          </div>
        </div>
      </div>

      {/* ALERTS */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
          <span>{error}</span>
          <button
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="ml-auto rounded-lg p-1 hover:bg-red-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 text-sm font-bold text-[#15803D] shadow-2xs">
          <span>{success}</span>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Departments"
          value={departments.length}
          icon={Building2}
          color="bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]"
          ribbon="from-[#22C55E] via-[#4ADE80] to-[#16A34A]"
          hoverBorder="hover:border-[#4ADE80]"
          hoverShadow="hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.22)]"
          tag="Campus Units"
          tagStyle="bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]"
        />
        <StatCard
          title="Academic Programs"
          value={programs.length}
          icon={GraduationCap}
          color="bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]"
          ribbon="from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]"
          hoverBorder="hover:border-[#2DD4BF]"
          hoverShadow="hover:shadow-[0_18px_34px_-8px_rgba(20,184,166,0.22)]"
          tag="Degrees"
          tagStyle="bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]"
        />
        <StatCard
          title="Total Faculty"
          value={totalFaculty}
          icon={Users}
          color="bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]"
          ribbon="from-[#84CC16] via-[#A3E635] to-[#65A30D]"
          hoverBorder="hover:border-[#A3E635]"
          hoverShadow="hover:shadow-[0_18px_34px_-8px_rgba(132,204,22,0.22)]"
          tag="Teaching Staff"
          tagStyle="bg-[#F7FEE7] text-[#3F6212] border-[#D9F99D]"
        />
        <StatCard
          title="Total Students"
          value={totalStudents}
          icon={BookOpen}
          color="bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]"
          ribbon="from-[#F59E0B] via-[#FBBF24] to-[#D97706]"
          hoverBorder="hover:border-[#FBBF24]"
          hoverShadow="hover:shadow-[0_18px_34px_-8px_rgba(245,158,11,0.22)]"
          tag="Enrolled"
          tagStyle="bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
        />
      </div>

      {/* INTERACTIVE TABS */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E2EBE7] bg-white p-1.5 shadow-2xs sm:w-fit">
        <button
          onClick={() => {
            setActiveTab('departments')
            setSearch('')
            setDepartmentFilter('all')
          }}
          className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-200 active:scale-95 ${
            activeTab === 'departments'
              ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.32)]'
              : 'text-[#52635D] hover:bg-[#F0FDF4] hover:text-[#15803D]'
          }`}
        >
          <Building2 size={17} /> Departments
          <span
            className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
              activeTab === 'departments'
                ? 'bg-white/25 text-white'
                : 'bg-[#F2F6F4] text-[#15803D]'
            }`}
          >
            {departments.length}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('programs')
            setSearch('')
            setDepartmentFilter('all')
          }}
          className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-200 active:scale-95 ${
            activeTab === 'programs'
              ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.32)]'
              : 'text-[#52635D] hover:bg-[#F0FDF4] hover:text-[#15803D]'
          }`}
        >
          <GraduationCap size={17} /> Programs
          <span
            className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
              activeTab === 'programs'
                ? 'bg-white/25 text-white'
                : 'bg-[#F2F6F4] text-[#15803D]'
            }`}
          >
            {programs.length}
          </span>
        </button>
      </div>

      {/* SEARCH AND FILTER */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="group relative flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
          />
          <input
            className={`${inputClass} pl-10 pr-9`}
            placeholder={
              activeTab === 'departments'
                ? 'Search departments...'
                : 'Search programs, codes or departments...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#697D76] hover:bg-[#DCFCE7] hover:text-[#0A1714]"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {activeTab === 'programs' && (
          <select
            className={`${inputClass} sm:max-w-xs`}
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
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
        )}
      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm font-medium text-[#5F706A]">
            <RefreshCw className="animate-spin text-[#16A34A]" size={20} />
            Loading academic records...
          </div>
        ) : activeTab === 'departments' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4">Programs</th>
                  <th className="px-6 py-4">Faculty</th>
                  <th className="px-6 py-4">Students</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredDepartments.map((department) => (
                  <tr
                    key={department.department_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-2.5 text-[#15803D] transition-transform duration-200 group-hover:scale-105 group-hover:rotate-3">
                          <Building2 size={19} />
                        </div>
                        <div>
                          <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                            {department.department_name}
                          </p>
                          <p className="text-xs text-[#697D76]">
                            ID: {department.department_id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-[#163029]">
                      {department.total_programs}
                    </td>
                    <td className="px-6 py-4 font-medium text-[#52635D]">
                      {department.total_faculty}
                    </td>
                    <td className="px-6 py-4 font-medium text-[#52635D]">
                      {department.total_students}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => openView(department)}
                          title="View"
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={17} />
                        </button>
                        <button
                          onClick={() => openEdit(department)}
                          title="Edit"
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          onClick={() => openDelete(department)}
                          title="Delete"
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredDepartments.length === 0 && (
                  <tr>
                    <td
                      colSpan="5"
                      className="p-10 text-center text-sm font-medium text-[#5F706A]"
                    >
                      No departments found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-6 py-4">Program</th>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4">Level</th>
                  <th className="px-6 py-4">Duration</th>
                  <th className="px-6 py-4">Students</th>
                  <th className="px-6 py-4">Courses</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredPrograms.map((program) => (
                  <tr
                    key={program.program_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-6 py-4">
                      <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                        {program.program_name}
                      </p>
                      <p className="mt-0.5 inline-block rounded-md bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-bold text-[#15803D]">
                        {program.program_code}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-medium text-[#52635D]">
                      {program.department_name}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${
                          program.program_level === 'PG'
                            ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                            : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                        }`}
                      >
                        {program.program_level}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-[#52635D]">
                      {program.duration_years} years
                    </td>
                    <td className="px-6 py-4 font-bold text-[#163029]">
                      {program.total_students}
                    </td>
                    <td className="px-6 py-4 font-bold text-[#163029]">
                      {program.total_courses}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => openView(program)}
                          title="View"
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={17} />
                        </button>
                        <button
                          onClick={() => openEdit(program)}
                          title="Edit"
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          onClick={() => openDelete(program)}
                          title="Delete"
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredPrograms.length === 0 && (
                  <tr>
                    <td
                      colSpan="7"
                      className="p-10 text-center text-sm font-medium text-[#5F706A]"
                    >
                      No programs found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT DEPARTMENT */}
      {(modal === 'createDepartment' || modal === 'editDepartment') && (
        <Modal
          title={
            modal === 'createDepartment' ? 'Add Department' : 'Edit Department'
          }
          onClose={() => setModal(null)}
        >
          <DepartmentForm
            initialData={selectedItem || emptyDepartment}
            onSubmit={handleSaveDepartment}
            onClose={() => setModal(null)}
            loading={saving}
          />
        </Modal>
      )}

      {/* CREATE / EDIT PROGRAM */}
      {(modal === 'createProgram' || modal === 'editProgram') && (
        <Modal
          title={
            modal === 'createProgram'
              ? 'Add Academic Program'
              : 'Edit Academic Program'
          }
          onClose={() => setModal(null)}
        >
          <ProgramForm
            initialData={selectedItem || emptyProgram}
            departments={departments}
            onSubmit={handleSaveProgram}
            onClose={() => setModal(null)}
            loading={saving}
          />
        </Modal>
      )}

      {/* VIEW DETAILS */}
      {modal === 'view' && selectedItem && (
        <Modal
          title={
            activeTab === 'departments'
              ? 'Department Details'
              : 'Program Details'
          }
          onClose={() => setModal(null)}
        >
          {activeTab === 'departments' ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                  Department Name
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#0A1714]">
                  {selectedItem.department_name}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#D9F99D] bg-[#F7FEE7]/60 p-4">
                  <Users className="mb-2 text-[#3F6212]" />
                  <p className="text-2xl font-extrabold text-[#0A1714]">
                    {selectedItem.total_faculty}
                  </p>
                  <p className="text-xs font-medium text-[#5F706A]">Faculty</p>
                </div>
                <div className="rounded-2xl border border-[#99F6E4] bg-[#F0FDFA]/70 p-4">
                  <GraduationCap className="mb-2 text-[#0F766E]" />
                  <p className="text-2xl font-extrabold text-[#0A1714]">
                    {selectedItem.total_programs}
                  </p>
                  <p className="text-xs font-medium text-[#5F706A]">Programs</p>
                </div>
                <div className="col-span-2 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4]/70 p-4">
                  <BookOpen className="mb-2 text-[#15803D]" />
                  <p className="text-2xl font-extrabold text-[#0A1714]">
                    {selectedItem.total_students}
                  </p>
                  <p className="text-xs font-medium text-[#5F706A]">Students</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                  Program Name
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#0A1714]">
                  {selectedItem.program_name}
                </p>
                <p className="mt-1 inline-block rounded-md bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-bold text-[#15803D]">
                  {selectedItem.program_code}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#99F6E4] bg-[#F0FDFA]/70 p-4">
                  <Layers className="mb-2 text-[#0F766E]" />
                  <p className="font-extrabold text-[#0A1714]">
                    {selectedItem.program_level}
                  </p>
                  <p className="text-xs font-medium text-[#5F706A]">
                    Program Level
                  </p>
                </div>
                <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4]/70 p-4">
                  <Clock className="mb-2 text-[#15803D]" />
                  <p className="font-extrabold text-[#0A1714]">
                    {selectedItem.duration_years} years
                  </p>
                  <p className="text-xs font-medium text-[#5F706A]">Duration</p>
                </div>
                <div className="col-span-2 rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                  <Building2 className="mb-2 text-[#16A34A]" />
                  <p className="font-bold text-[#0A1714]">
                    {selectedItem.department_name}
                  </p>
                  <p className="text-xs font-medium text-[#5F706A]">
                    Department
                  </p>
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* DELETE CONFIRMATION */}
      {modal === 'delete' && selectedItem && (
        <Modal title="Confirm Deletion" onClose={() => setModal(null)}>
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertCircle size={28} />
            </div>
            <h3 className="text-lg font-extrabold text-[#0A1714]">
              Are you sure?
            </h3>
            <p className="mt-2 text-sm text-[#52635D]">
              You are about to delete{' '}
              <strong className="text-[#0A1714]">
                {activeTab === 'departments'
                  ? selectedItem.department_name
                  : selectedItem.program_name}
              </strong>
              . This action cannot be undone.
            </p>
            <p className="mt-2 text-xs text-[#697D76]">
              Records with linked faculty, students or courses cannot be
              deleted.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                onClick={() => setModal(null)}
                className="rounded-2xl border border-[#CBE6D8] bg-white px-5 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={saving}
                className="rounded-2xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50"
              >
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}