import { useEffect, useMemo, useState, useRef } from 'react'
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  Pencil,
  Trash2,
  Eye,
  X,
  RefreshCw,
  GraduationCap,
  Users,
  AlertCircle,
  UserRound,
  Sparkles,
} from 'lucide-react'

import {
  getCourses,
  getCourseOptions,
  createCourse,
  updateCourse,
  deleteCourse,
} from '../../services/courseService'

const emptyForm = {
  course_code: '',
  course_name: '',
  credits: 3,
  semester: '',
  program_id: '',
  faculty_id: '',
}

const inputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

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
            type="button"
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

function CourseForm({ initialData, options, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState(initialData || emptyForm)
  const [error, setError] = useState('')

  const selectedProgram = options.programs.find(
    (program) => String(program.program_id) === String(form.program_id)
  )

  const availableFaculty = options.faculty.filter(
    (member) =>
      !selectedProgram ||
      Number(member.department_id) === Number(selectedProgram.department_id)
  )

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'program_id' ? { faculty_id: '' } : {}),
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (
      !form.course_code.trim() ||
      !form.course_name.trim() ||
      !form.semester ||
      !form.program_id
    ) {
      setError('Please complete all required fields.')
      return
    }

    try {
      await onSubmit({
        course_code: form.course_code.trim().toUpperCase(),
        course_name: form.course_name.trim(),
        credits: Number(form.credits),
        semester: Number(form.semester),
        program_id: Number(form.program_id),
        faculty_id: form.faculty_id ? Number(form.faculty_id) : null,
      })
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to save course. Please try again.'
      )
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
          Course Code *
        </label>
        <input
          name="course_code"
          value={form.course_code}
          onChange={handleChange}
          placeholder="e.g. CSE301"
          className={inputClass}
          required
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
          Course Name *
        </label>
        <input
          name="course_name"
          value={form.course_name}
          onChange={handleChange}
          placeholder="Enter course name"
          className={inputClass}
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
            Credits *
          </label>
          <input
            type="number"
            name="credits"
            min="1"
            max="10"
            value={form.credits}
            onChange={handleChange}
            className={inputClass}
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
            Semester *
          </label>
          <select
            name="semester"
            value={form.semester}
            onChange={handleChange}
            className={inputClass}
            required
          >
            <option value="">Select semester</option>
            {Array.from({ length: 8 }, (_, index) => index + 1).map(
              (semester) => (
                <option key={semester} value={semester}>
                  Semester {semester}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
          Program *
        </label>
        <select
          name="program_id"
          value={form.program_id}
          onChange={handleChange}
          className={inputClass}
          required
        >
          <option value="">Select program</option>
          {options.programs.map((program) => (
            <option key={program.program_id} value={program.program_id}>
              {program.program_name} ({program.program_code})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
          Assign Faculty
        </label>
        <select
          name="faculty_id"
          value={form.faculty_id}
          onChange={handleChange}
          className={inputClass}
        >
          <option value="">Not assigned</option>
          {availableFaculty.map((member) => (
            <option key={member.faculty_id} value={member.faculty_id}>
              {member.first_name} {member.last_name || ''} —{' '}
              {member.employee_id}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-xs text-[#5F706A]">
          Faculty from the selected program's department are shown.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="shrink-0 text-red-500" />
          {error}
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
          {saving ? 'Saving...' : 'Save Course'}
        </button>
      </div>
    </form>
  )
}

function CourseDetails({ course, onClose, onEdit }) {
  const facultyName = course.faculty_first_name
    ? `${course.faculty_first_name} ${course.faculty_last_name || ''}`
    : 'Not assigned'

  const details = [
    { label: 'Course Code', value: course.course_code },
    { label: 'Course Name', value: course.course_name },
    { label: 'Program', value: course.program_name },
    { label: 'Department', value: course.department_name },
    { label: 'Semester', value: `Semester ${course.semester}` },
    { label: 'Credits', value: course.credits },
    { label: 'Assigned Faculty', value: facultyName },
    { label: 'Enrolled Students', value: course.enrolled_students ?? 0 },
  ]

  return (
    <Modal title="Course Details" onClose={onClose}>
      <div className="mb-5 flex items-center gap-4 rounded-2xl border border-[#86EFAC] bg-gradient-to-r from-[#F0FDF4] to-[#ECFCCB]/60 p-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white shadow-sm">
          <BookOpen size={28} />
        </div>
        <div>
          <h3 className="text-lg font-extrabold text-[#0A1714]">
            {course.course_name}
          </h3>
          <p className="mt-0.5 inline-block rounded-md bg-white/80 px-2 py-0.5 text-xs font-bold text-[#15803D]">
            {course.course_code}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {details.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-3.5"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
              {item.label}
            </p>
            <p className="mt-1 text-sm font-extrabold text-[#0A1714]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={() => onEdit(course)}
          className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
        >
          <Pencil size={16} />
          Edit Course
        </button>
      </div>
    </Modal>
  )
}

export default function CourseManagement() {
  const [courses, setCourses] = useState([])
  const [options, setOptions] = useState({ programs: [], faculty: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [programFilter, setProgramFilter] = useState('all')
  const [semesterFilter, setSemesterFilter] = useState('all')
  const [facultyFilter, setFacultyFilter] = useState('all')
  const [modal, setModal] = useState(null)
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [pageError, setPageError] = useState('')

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

  const loadData = async () => {
    setLoading(true)
    setPageError('')

    try {
      const [courseResponse, optionResponse] = await Promise.all([
        getCourses(),
        getCourseOptions(),
      ])

      setCourses(courseResponse.courses || [])
      setOptions({
        programs: optionResponse.programs || [],
        faculty: optionResponse.faculty || [],
      })
    } catch (err) {
      setPageError(
        err.response?.data?.detail ||
          'Unable to load course information.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredCourses = useMemo(() => {
    const term = search.toLowerCase().trim()

    return courses.filter((course) => {
      const matchesSearch =
        !term ||
        (course.course_code || '').toLowerCase().includes(term) ||
        (course.course_name || '').toLowerCase().includes(term) ||
        (course.faculty_first_name || '').toLowerCase().includes(term) ||
        (course.faculty_last_name || '').toLowerCase().includes(term)

      const matchesProgram =
        programFilter === 'all' ||
        String(course.program_id) === String(programFilter)

      const matchesSemester =
        semesterFilter === 'all' ||
        String(course.semester) === String(semesterFilter)

      const matchesFaculty =
        facultyFilter === 'all' ||
        String(course.faculty_id) === String(facultyFilter)

      return (
        matchesSearch &&
        matchesProgram &&
        matchesSemester &&
        matchesFaculty
      )
    })
  }, [courses, search, programFilter, semesterFilter, facultyFilter])

  const assignedCount = courses.filter((course) => course.faculty_id).length
  const unassignedCount = courses.length - assignedCount
  const totalCredits = courses.reduce(
    (sum, course) => sum + Number(course.credits || 0),
    0
  )

  const openAddModal = () => {
    setSelectedCourse(null)
    setModal('add')
  }

  const openEditModal = (course) => {
    setSelectedCourse(course)
    setModal('edit')
  }

  const handleCreate = async (data) => {
    setSaving(true)
    try {
      await createCourse(data)
      setModal(null)
      await loadData()
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (data) => {
    setSaving(true)
    try {
      await updateCourse(selectedCourse.course_id, data)
      setModal(null)
      setSelectedCourse(null)
      await loadData()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (course) => {
    const confirmed = window.confirm(
      `Delete ${course.course_code} - ${course.course_name}?`
    )

    if (!confirmed) return

    try {
      await deleteCourse(course.course_id)
      await loadData()
    } catch (err) {
      window.alert(
        err.response?.data?.detail ||
          'Unable to delete this course.'
      )
    }
  }

  const statCards = [
    {
      label: 'Total Courses',
      value: courses.length,
      icon: BookOpen,
      color: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
      badge: 'Catalogue',
      badgeStyle: 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]',
    },
    {
      label: 'Faculty Assigned',
      value: assignedCount,
      icon: Users,
      color: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
      badge: 'Active Staff',
      badgeStyle: 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]',
    },
    {
      label: 'Unassigned Courses',
      value: unassignedCount,
      icon: UserRound,
      color: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hoverBorder: 'hover:border-[#FBBF24]',
      badge: 'Needs Faculty',
      badgeStyle: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]',
    },
    {
      label: 'Total Credit Points',
      value: totalCredits,
      icon: GraduationCap,
      color: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
      badge: 'Curriculum',
      badgeStyle: 'bg-[#F7FEE7] text-[#3F6212] border border-[#D9F99D]',
    },
  ]

  const filterSelectClass =
    'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3 py-2.5 text-sm font-medium text-[#0A1714] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

  return (
    <div className="space-y-6 p-4 pb-8 md:p-6">
      {/* HEADER */}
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
              Syllabus & Credits
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Course Management
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage course catalogues, semester details and faculty assignments.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
          >
            <Plus size={18} />
            Add Course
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
            {pageError}
          </div>
          <button
            type="button"
            onClick={loadData}
            className="font-bold underline hover:text-red-900"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => (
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
                <item.icon size={22} strokeWidth={2} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="grid grid-cols-1 gap-3 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-4 md:grid-cols-2 xl:grid-cols-5">
          <div className="group relative xl:col-span-2">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search course code, name or faculty..."
              className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-2.5 pl-10 pr-9 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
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

          <div className="relative">
            <Filter
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#16A34A]"
            />
            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className={`${filterSelectClass} pl-9 pr-2`}
            >
              <option value="all">All Programs</option>
              {options.programs.map((program) => (
                <option key={program.program_id} value={program.program_id}>
                  {program.program_code}
                </option>
              ))}
            </select>
          </div>

          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className={filterSelectClass}
          >
            <option value="all">All Semesters</option>
            {Array.from({ length: 8 }, (_, index) => index + 1).map(
              (semester) => (
                <option key={semester} value={semester}>
                  Semester {semester}
                </option>
              )
            )}
          </select>

          <select
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
            className={filterSelectClass}
          >
            <option value="all">All Faculty</option>
            {options.faculty.map((member) => (
              <option key={member.faculty_id} value={member.faculty_id}>
                {member.first_name} {member.last_name || ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadData}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#15803D] transition hover:bg-[#F0FDF4] active:scale-95 xl:col-span-5 xl:justify-self-end"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left">
            <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
              <tr>
                <th className="px-5 py-4">Course</th>
                <th className="px-5 py-4">Program</th>
                <th className="px-5 py-4">Semester</th>
                <th className="px-5 py-4">Credits</th>
                <th className="px-5 py-4">Faculty</th>
                <th className="px-5 py-4">Students</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E7EFEA]">
              {loading ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-12 text-center text-sm font-medium text-[#5F706A]"
                  >
                    Loading courses...
                  </td>
                </tr>
              ) : filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center">
                    <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
                      <BookOpen size={26} />
                    </div>
                    <p className="font-bold text-[#0A1714]">
                      No courses found
                    </p>
                    <p className="mt-1 text-sm text-[#5F706A]">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course) => (
                  <tr
                    key={course.course_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-5 py-4">
                      <span className="inline-block rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-extrabold text-[#15803D]">
                        {course.course_code}
                      </span>
                      <p className="mt-1 text-sm font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                        {course.course_name}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-[#163029]">
                        {course.program_code}
                      </p>
                      <p className="text-xs text-[#5F706A]">
                        {course.department_name}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-[#52635D]">
                      Semester {course.semester}
                    </td>

                    <td className="px-5 py-4 text-sm font-extrabold text-[#15803D]">
                      {course.credits}
                    </td>

                    <td className="px-5 py-4">
                      {course.faculty_first_name ? (
                        <>
                          <p className="text-sm font-bold text-[#0A1714]">
                            {course.faculty_first_name}{' '}
                            {course.faculty_last_name || ''}
                          </p>
                          <p className="text-xs text-[#697D76]">
                            {course.employee_id}
                          </p>
                        </>
                      ) : (
                        <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-bold text-[#B45309]">
                          Not assigned
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-sm font-bold text-[#163029]">
                      {course.enrolled_students ?? 0}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          title="View course"
                          onClick={() => {
                            setSelectedCourse(course)
                            setModal('view')
                          }}
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={17} />
                        </button>
                        <button
                          type="button"
                          title="Edit course"
                          onClick={() => openEditModal(course)}
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          type="button"
                          title="Delete course"
                          onClick={() => handleDelete(course)}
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
          Showing {filteredCourses.length} of {courses.length} courses
        </div>
      </div>

      {modal === 'add' && (
        <Modal title="Add New Course" onClose={() => setModal(null)}>
          <CourseForm
            initialData={emptyForm}
            options={options}
            onSubmit={handleCreate}
            onCancel={() => setModal(null)}
            saving={saving}
          />
        </Modal>
      )}

      {modal === 'edit' && selectedCourse && (
        <Modal title="Edit Course" onClose={() => setModal(null)}>
          <CourseForm
            initialData={{
              course_code: selectedCourse.course_code || '',
              course_name: selectedCourse.course_name || '',
              credits: selectedCourse.credits || 3,
              semester: String(selectedCourse.semester || ''),
              program_id: String(selectedCourse.program_id || ''),
              faculty_id: selectedCourse.faculty_id
                ? String(selectedCourse.faculty_id)
                : '',
            }}
            options={options}
            onSubmit={handleUpdate}
            onCancel={() => setModal(null)}
            saving={saving}
          />
        </Modal>
      )}

      {modal === 'view' && selectedCourse && (
        <CourseDetails
          course={selectedCourse}
          onClose={() => setModal(null)}
          onEdit={openEditModal}
        />
      )}
    </div>
  )
}