import { useEffect, useMemo, useState, useRef } from 'react'

import {
  CalendarDays,
  Clock,
  Users,
  Building2,
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Filter,
  AlertCircle,
  CheckCircle2,
  Loader2,
  WandSparkles,
  ChevronDown,
  Eye,
  Save,
  RotateCcw,
  Globe,
  ListChecks,
  Sparkles,
} from 'lucide-react'

import {
  getTimetableOptions,
  getAdminTimetable,
  createTimetableEntry,
  updateTimetableEntry,
  deleteTimetableEntry,
  previewBulkTimetable,
  generateBulkTimetable,
  previewGlobalTimetable,
  generateGlobalTimetable,
} from '../../services/adminTimetableService'

import BulkTimetableManagement from '../../components/Admin/BulkTimetableManagement'

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

const WORKING_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
]

const EMPTY_FORM = {
  course_id: '',
  classroom_id: '',
  day_of_week: 'Monday',
  start_time: '09:00',
  end_time: '10:00',
  academic_year: '2026-27',
}

const controlClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

const modalFieldClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

function getErrorMessage(error) {
  const detail = error.response?.data?.detail

  if (typeof detail === 'string') return detail
  if (detail?.message) return detail.message

  return error.message || 'Something went wrong. Please try again.'
}

function formatTime(value) {
  if (!value) return '-'

  const [hour, minute] = String(value).split(':')
  const h = Number(hour)

  const suffix = h >= 12 ? 'PM' : 'AM'
  const formattedHour = h % 12 || 12

  return `${formattedHour}:${minute} ${suffix}`
}

function SpotlightBanner({ children, className = '' }) {
  const bannerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleMouseMove = (e) => {
    if (!bannerRef.current) return
    const rect = bannerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  return (
    <div
      ref={bannerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
      className={`relative overflow-hidden border-b border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] text-white ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: spotlight.active ? 1 : 0,
          background: `radial-gradient(400px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  ribbon,
  hoverBorder,
  badge,
  badgeClass,
}) {
  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${hoverBorder}`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${ribbon}`}
      />

      <div className="mt-1 flex items-start justify-between">
        <div>
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeClass}`}
          >
            {badge}
          </span>

          <p className="mt-2.5 text-sm font-semibold text-[#52635D]">
            {title}
          </p>

          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {value}
          </h2>
        </div>

        <div
          className={`rounded-2xl p-3.5 shadow-2xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${color}`}
        >
          <Icon size={24} strokeWidth={2} />
        </div>
      </div>
    </div>
  )
}

function Timetable() {
  const [options, setOptions] = useState({
    batches: [],
    courses: [],
    faculty: [],
    classrooms: [],
    days: DAYS,
    academic_years: ['2026-27'],
  })

  const [timetable, setTimetable] = useState([])

  const [filters, setFilters] = useState({
    academic_year: '',
    program_id: '',
    semester: '',
    day_of_week: '',
  })

  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')

  // SINGLE-BATCH TIMETABLE BUILDER
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkBatchId, setBulkBatchId] = useState('')
  const [bulkPreview, setBulkPreview] = useState(null)
  const [bulkLoading, setBulkLoading] = useState(false)
  const [bulkSaving, setBulkSaving] = useState(false)
  const [bulkError, setBulkError] = useState('')
  const [bulkSuccess, setBulkSuccess] = useState('')

  // GLOBAL TIMETABLE GENERATOR
  const [globalOpen, setGlobalOpen] = useState(false)
  const [globalAcademicYear, setGlobalAcademicYear] = useState('')
  const [globalPreview, setGlobalPreview] = useState(null)
  const [globalLoading, setGlobalLoading] = useState(false)
  const [globalSaving, setGlobalSaving] = useState(false)
  const [globalError, setGlobalError] = useState('')
  const [globalSuccess, setGlobalSuccess] = useState('')

  const heroRef = useRef(null)
  const [heroSpotlight, setHeroSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setHeroSpotlight({ x, y, active: true })
  }

  // LOAD OPTIONS
  const fetchOptions = async () => {
    const data = await getTimetableOptions()

    const years = data.academic_years || ['2026-27']

    setOptions({
      batches: data.batches || [],
      courses: data.courses || [],
      faculty: data.faculty || [],
      classrooms: data.classrooms || [],
      days: data.days || DAYS,
      academic_years: years,
    })

    setGlobalAcademicYear((previous) =>
      previous || years[0] || ''
    )
  }

  // LOAD TIMETABLE
  const fetchTimetable = async () => {
    setLoading(true)
    setError('')

    try {
      const params = {}

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== '') params[key] = value
      })

      const data = await getAdminTimetable(params)
      setTimetable(data || [])
    } catch (err) {
      console.error('Timetable loading error:', err)
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const initialize = async () => {
      try {
        await fetchOptions()
      } catch (err) {
        console.error('Options loading error:', err)
        setError(getErrorMessage(err))
      }
    }

    initialize()
  }, [])

  useEffect(() => {
    fetchTimetable()
  }, [
    filters.academic_year,
    filters.program_id,
    filters.semester,
    filters.day_of_week,
  ])

  // DERIVED DATA
  const programs = useMemo(() => {
    const unique = new Map()

    options.courses.forEach((course) => {
      unique.set(course.program_id, {
        program_id: course.program_id,
        program_name: course.program_name,
      })
    })

    return [...unique.values()].sort((a, b) =>
      a.program_name.localeCompare(b.program_name)
    )
  }, [options.courses])

  const filteredTimetable = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return timetable

    return timetable.filter((item) =>
      [
        item.course_code,
        item.course_name,
        item.faculty_name,
        item.employee_id,
        item.room_number,
        item.building_name,
        item.program_name,
        item.batch_name,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(term)
        )
    )
  }, [timetable, search])

  const stats = useMemo(
    () => ({
      classes: timetable.length,
      faculty: new Set(timetable.map((item) => item.faculty_id)).size,
      classrooms: new Set(timetable.map((item) => item.classroom_id)).size,
      courses: new Set(timetable.map((item) => item.course_id)).size,
    }),
    [timetable]
  )

  const selectedCourse = options.courses.find(
    (course) => String(course.course_id) === String(form.course_id)
  )

  // SINGLE-BATCH BUILDER DATA
  const selectedBatch = options.batches.find(
    (batch) => String(batch.batch_id) === String(bulkBatchId)
  )

  const bulkCourses = useMemo(() => {
    if (!selectedBatch) return []

    return options.courses
      .filter(
        (course) =>
          Number(course.program_id) === Number(selectedBatch.program_id) &&
          Number(course.semester) === Number(selectedBatch.semester)
      )
      .sort((a, b) =>
        String(a.course_code).localeCompare(String(b.course_code))
      )
  }, [options.courses, selectedBatch])

  const uniqueClassrooms = useMemo(() => {
    const unique = new Map()

    options.classrooms.forEach((room) => {
      unique.set(room.classroom_id, room)
    })

    return [...unique.values()]
  }, [options.classrooms])

  const previewEntries = useMemo(() => {
    if (!bulkPreview?.entries) return []

    return [...bulkPreview.entries].sort((a, b) => {
      const dayDifference =
        WORKING_DAYS.indexOf(a.day_of_week) -
        WORKING_DAYS.indexOf(b.day_of_week)

      if (dayDifference !== 0) return dayDifference

      return String(a.start_time).localeCompare(String(b.start_time))
    })
  }, [bulkPreview])

  const previewStats = useMemo(() => {
    if (!previewEntries.length) {
      return { total: 0, subjects: 0, days: 0 }
    }

    return {
      total: previewEntries.length,
      subjects: new Set(previewEntries.map((item) => item.course_id)).size,
      days: new Set(previewEntries.map((item) => item.day_of_week)).size,
    }
  }, [previewEntries])

  // GLOBAL PREVIEW DATA
  const globalEntries = useMemo(() => {
    if (!globalPreview?.new_entries) return []

    return [...globalPreview.new_entries].sort((a, b) => {
      const dayDifference =
        WORKING_DAYS.indexOf(a.day_of_week) -
        WORKING_DAYS.indexOf(b.day_of_week)

      if (dayDifference !== 0) return dayDifference

      return String(a.start_time).localeCompare(String(b.start_time))
    })
  }, [globalPreview])

  const globalStats = useMemo(
    () => ({
      periods: globalPreview?.total_new_periods || 0,
      blocks: globalPreview?.total_new_blocks || 0,
      batches: globalPreview?.active_batches || 0,
      existing: globalPreview?.existing_entries || 0,
    }),
    [globalPreview]
  )

  const globalCoursesBySemester = useMemo(() => {
    if (!globalPreview?.course_summary) return []

    return globalPreview.course_summary
  }, [globalPreview])

  // FILTER HANDLING
  const updateFilter = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  const resetFilters = () => {
    setFilters({
      academic_year: '',
      program_id: '',
      semester: '',
      day_of_week: '',
    })

    setSearch('')
  }

  // INDIVIDUAL MODAL HANDLING
  const openCreateModal = () => {
    setEditingId(null)

    setForm({
      ...EMPTY_FORM,
      academic_year:
        filters.academic_year ||
        options.academic_years[0] ||
        '2026-27',
    })

    setError('')
    setModalOpen(true)
  }

  const openEditModal = (item) => {
    setEditingId(item.timetable_id)

    setForm({
      course_id: String(item.course_id),
      classroom_id: String(item.classroom_id),
      day_of_week: item.day_of_week,
      start_time: String(item.start_time).slice(0, 5),
      end_time: String(item.end_time).slice(0, 5),
      academic_year: item.academic_year,
    })

    setError('')
    setModalOpen(true)
  }

  const closeModal = () => {
    if (saving) return

    setModalOpen(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError('')
  }

  const updateForm = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  // INDIVIDUAL CREATE / UPDATE
  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!form.course_id || !form.classroom_id) {
      setError('Please select a course and classroom.')
      return
    }

    if (form.start_time >= form.end_time) {
      setError('End time must be later than start time.')
      return
    }

    const payload = {
      course_id: Number(form.course_id),
      classroom_id: Number(form.classroom_id),
      day_of_week: form.day_of_week,
      start_time: form.start_time,
      end_time: form.end_time,
      academic_year: form.academic_year.trim(),
    }

    if (!payload.academic_year) {
      setError('Please enter the academic year.')
      return
    }

    setSaving(true)

    try {
      if (editingId) {
        await updateTimetableEntry(editingId, payload)
        setSuccess('Timetable entry updated successfully.')
      } else {
        await createTimetableEntry(payload)
        setSuccess('Timetable entry created successfully.')
      }

      setModalOpen(false)
      setEditingId(null)

      await fetchTimetable()
    } catch (err) {
      console.error('Timetable save error:', err)
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  // INDIVIDUAL DELETE
  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Delete the timetable entry for ${item.course_code} on ${item.day_of_week}?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')
    setDeletingId(item.timetable_id)

    try {
      await deleteTimetableEntry(item.timetable_id)

      setSuccess('Timetable entry deleted successfully.')
      await fetchTimetable()
    } catch (err) {
      console.error('Timetable delete error:', err)
      setError(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  // SINGLE-BATCH BUILDER
  const toggleBulkBuilder = () => {
    setBulkOpen((previous) => !previous)
    setBulkError('')
    setBulkSuccess('')
  }

  const resetBulkBuilder = () => {
    setBulkBatchId('')
    setBulkPreview(null)
    setBulkError('')
    setBulkSuccess('')
  }

  const handleBulkBatchChange = (batchId) => {
    setBulkBatchId(batchId)
    setBulkPreview(null)
    setBulkError('')
    setBulkSuccess('')
  }

  const handleBulkPreview = async () => {
    setBulkError('')
    setBulkSuccess('')
    setBulkPreview(null)

    if (!selectedBatch) {
      setBulkError('Please select a batch.')
      return
    }

    if (bulkCourses.length === 0) {
      setBulkError('No curriculum subjects were found for this batch.')
      return
    }

    setBulkLoading(true)

    try {
      const response = await previewBulkTimetable({
        batch_id: Number(selectedBatch.batch_id),
        academic_year: selectedBatch.academic_year,
      })

      setBulkPreview(response)
      setBulkSuccess('Timetable preview generated successfully.')
    } catch (err) {
      console.error('Bulk timetable preview error:', err)
      setBulkError(getErrorMessage(err))
    } finally {
      setBulkLoading(false)
    }
  }

  const handleBulkSave = async () => {
    setBulkError('')
    setBulkSuccess('')

    if (!selectedBatch || !bulkPreview?.entries?.length) {
      setBulkError('Generate a timetable preview before saving.')
      return
    }

    const entries = bulkPreview.entries.map((entry) => ({
      batch_id: Number(selectedBatch.batch_id),
      course_id: Number(entry.course_id),
      faculty_id: Number(entry.faculty_id),
      classroom_id: Number(entry.classroom_id),
      day_of_week: entry.day_of_week,
      start_time: entry.start_time,
      end_time: entry.end_time,
      academic_year: entry.academic_year || selectedBatch.academic_year,
    }))

    setBulkSaving(true)

    try {
      const response = await generateBulkTimetable({
        batch_id: Number(selectedBatch.batch_id),
        academic_year: selectedBatch.academic_year,
        entries,
      })

      setBulkSuccess(
        response.message ||
          'Weekly timetable generated successfully.'
      )

      setBulkPreview(null)
      setBulkBatchId('')

      await fetchTimetable()
    } catch (err) {
      console.error('Bulk timetable save error:', err)
      setBulkError(getErrorMessage(err))
    } finally {
      setBulkSaving(false)
    }
  }

  // GLOBAL TIMETABLE GENERATOR
  const toggleGlobalGenerator = () => {
    setGlobalOpen((previous) => !previous)
    setGlobalError('')
    setGlobalSuccess('')
  }

  const resetGlobalGenerator = () => {
    setGlobalPreview(null)
    setGlobalError('')
    setGlobalSuccess('')
  }

  const handleGlobalPreview = async () => {
    setGlobalError('')
    setGlobalSuccess('')
    setGlobalPreview(null)

    if (!globalAcademicYear) {
      setGlobalError('Please select an academic year.')
      return
    }

    setGlobalLoading(true)

    try {
      const response = await previewGlobalTimetable({
        academic_year: globalAcademicYear,
      })

      setGlobalPreview(response)
      setGlobalSuccess('Global timetable preview generated successfully.')
    } catch (err) {
      console.error('Global timetable preview error:', err)
      setGlobalError(getErrorMessage(err))
    } finally {
      setGlobalLoading(false)
    }
  }

  const handleGlobalGenerate = async () => {
    if (!globalPreview) {
      setGlobalError('Generate a preview before saving the global timetable.')
      return
    }

    const confirmed = window.confirm(
      `Generate and save ${globalPreview.total_new_periods || 0} new timetable entries for all ${globalPreview.active_batches || 0} active batches in ${globalAcademicYear}? Existing timetable entries will be preserved.`
    )

    if (!confirmed) return

    setGlobalError('')
    setGlobalSuccess('')
    setGlobalSaving(true)

    try {
      const response = await generateGlobalTimetable({
        academic_year: globalAcademicYear,
      })

      setGlobalSuccess(
        response.message ||
          `Global timetable generated. ${response.created_count || 0} entries saved.`
      )

      setGlobalPreview(null)

      await fetchTimetable()
    } catch (err) {
      console.error('Global timetable generation error:', err)
      setGlobalError(getErrorMessage(err))
    } finally {
      setGlobalSaving(false)
    }
  }

  // PREVIEW LOOKUP HELPERS
  const getPreviewCourse = (courseId) => {
    return options.courses.find(
      (course) => Number(course.course_id) === Number(courseId)
    )
  }

  const getPreviewFaculty = (facultyId) => {
    return options.faculty.find(
      (faculty) => Number(faculty.faculty_id) === Number(facultyId)
    )
  }

  const getPreviewClassroom = (classroomId) => {
    return uniqueClassrooms.find(
      (room) => Number(room.classroom_id) === Number(classroomId)
    )
  }

  // RENDER
  return (
    <div className="space-y-6 p-4 pb-8 md:p-6">
      {/* PAGE HEADING */}
      <div
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setHeroSpotlight((s) => ({ ...s, active: false }))}
        className="relative overflow-hidden rounded-3xl border border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-6 text-white shadow-[0_18px_42px_-12px_rgba(10,23,20,0.3)]"
      >
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: heroSpotlight.active ? 1 : 0,
            background: `radial-gradient(400px circle at ${heroSpotlight.x}% ${heroSpotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Schedule & Room Allocation
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Timetable Management
            </h1>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              Create, manage and monitor university class schedules
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleGlobalGenerator}
              className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-bold shadow-sm transition ${
                globalOpen
                  ? 'border-[#2DD4BF] bg-[#14B8A6] text-white'
                  : 'border-[#2D5A4C] bg-white/10 text-white backdrop-blur-xs hover:bg-white/15'
              }`}
            >
              <Globe size={18} />
              Global Generator
              <ChevronDown
                size={17}
                className={`transition-transform ${globalOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={toggleBulkBuilder}
              className={`inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-bold shadow-sm transition ${
                bulkOpen
                  ? 'border-[#A3E635] bg-[#84CC16] text-[#0A1714]'
                  : 'border-[#2D5A4C] bg-white/10 text-white backdrop-blur-xs hover:bg-white/15'
              }`}
            >
              <WandSparkles size={18} />
              Batch Timetable
              <ChevronDown
                size={17}
                className={`transition-transform ${bulkOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
            >
              <Plus size={18} />
              Add Timetable
            </button>
          </div>
        </div>
      </div>

      {/* GLOBAL TIMETABLE GENERATOR */}
      {globalOpen && (
        <div className="overflow-hidden rounded-3xl border border-[#99F6E4] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <SpotlightBanner className="p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Globe className="text-[#2DD4BF]" size={21} />

                  <h2 className="text-lg font-extrabold tracking-tight text-white">
                    Global Timetable Generator
                  </h2>
                </div>

                <p className="mt-1 text-sm text-[#A7BDB5]">
                  Generate a coordinated weekly timetable for all active batches
                  in an academic year. Shared faculty and classrooms are considered.
                </p>
              </div>

              <button
                type="button"
                onClick={resetGlobalGenerator}
                disabled={globalLoading || globalSaving}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/15 disabled:opacity-50"
              >
                <RotateCcw size={15} />
                Reset Preview
              </button>
            </div>
          </SpotlightBanner>

          <div className="space-y-5 p-5 sm:p-6">
            {globalError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
                <span>{globalError}</span>
              </div>
            )}

            {globalSuccess && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-3.5 text-sm font-semibold text-[#15803D]"
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#16A34A]" />
                <span>{globalSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                  Academic Year *
                </label>

                <select
                  value={globalAcademicYear}
                  onChange={(e) => {
                    setGlobalAcademicYear(e.target.value)
                    setGlobalPreview(null)
                    setGlobalError('')
                    setGlobalSuccess('')
                  }}
                  disabled={globalLoading || globalSaving}
                  className={controlClass}
                >
                  <option value="">Select academic year</option>

                  {options.academic_years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleGlobalPreview}
                  disabled={
                    globalLoading ||
                    globalSaving ||
                    !globalAcademicYear
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#14B8A6] to-[#0D9488] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(13,148,136,0.28)] transition-all hover:-translate-y-0.5 hover:from-[#2DD4BF] hover:to-[#14B8A6] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {globalLoading ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Eye size={17} />
                  )}

                  {globalLoading
                    ? 'Generating Global Preview...'
                    : 'Generate Global Preview'}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[#99F6E4] bg-[#F0FDFA]/70 p-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                Global Scheduling Rules
              </h3>

              <div className="mt-3 grid grid-cols-1 gap-2 text-xs font-medium text-[#52635D] sm:grid-cols-2">
                <p>• All active batches in the selected academic year</p>
                <p>• Monday to Friday working schedule</p>
                <p>• Six 55-minute teaching periods per day</p>
                <p>• Lunch break: 11:45 AM – 12:15 PM</p>
                <p>• Shared faculty conflicts are checked globally</p>
                <p>• Shared classroom and laboratory conflicts are checked</p>
                <p>• Existing timetable entries are treated as fixed reservations</p>
                <p>• Existing entries are not overwritten</p>
              </div>

              <p className="mt-3 text-xs font-semibold text-[#0F766E]">
                Project sessions follow the configured grouping policy:
                three periods are grouped as 2+1, and four periods as 2+2.
                Double-period sessions must remain consecutive and cannot cross lunch.
              </p>
            </div>

            {globalPreview && (
              <div className="space-y-5 border-t border-dashed border-[#DCE7E2] pt-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0A1714]">
                      Global Timetable Preview
                    </h3>

                    <p className="mt-0.5 text-sm text-[#5F706A]">
                      Academic Year: {globalPreview.academic_year}
                    </p>
                  </div>

                  <span className="w-fit rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#15803D]">
                    Preview Generated
                  </span>
                </div>

                {/* GLOBAL SUMMARY CARDS */}
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                    <p className="text-xs font-semibold text-[#5F706A]">Active Batches</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
                      {globalStats.batches}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                    <p className="text-xs font-semibold text-[#5F706A]">New Periods</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
                      {globalStats.periods}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                    <p className="text-xs font-semibold text-[#5F706A]">Scheduled Blocks</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
                      {globalStats.blocks}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                    <p className="text-xs font-semibold text-[#5F706A]">Existing Fixed Entries</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
                      {globalStats.existing}
                    </p>
                  </div>
                </div>

                {/* SEMESTER SUMMARY */}
                <div className="overflow-hidden rounded-2xl border border-[#E2EBE7]">
                  <div className="border-b border-[#E7EFEA] bg-[#F8FBF9] px-4 py-3">
                    <h4 className="text-sm font-extrabold text-[#0A1714]">
                      Course Workload Summary
                    </h4>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[750px] text-left text-sm">
                      <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                        <tr>
                          <th className="px-4 py-3">Batch</th>
                          <th className="px-4 py-3">Semester</th>
                          <th className="px-4 py-3">Course</th>
                          <th className="px-4 py-3">Weekly Periods</th>
                          <th className="px-4 py-3">Existing</th>
                          <th className="px-4 py-3">New</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#E7EFEA] bg-white">
                        {globalCoursesBySemester.map((item, index) => (
                          <tr
                            key={`${item.batch_id}-${item.course_id}-${index}`}
                            className="transition-colors hover:bg-[#F7FCF9]"
                          >
                            <td className="px-4 py-3 font-semibold text-[#0A1714]">
                              {item.batch_name}
                            </td>

                            <td className="px-4 py-3 text-[#52635D]">
                              Semester {item.semester || '-'}
                            </td>

                            <td className="px-4 py-3">
                              <span className="font-extrabold text-[#15803D]">
                                {item.course_code}
                              </span>
                            </td>

                            <td className="px-4 py-3 font-medium text-[#52635D]">
                              {item.weekly_periods}
                            </td>

                            <td className="px-4 py-3 font-medium text-[#52635D]">
                              {item.existing_periods}
                            </td>

                            <td className="px-4 py-3 font-extrabold text-[#0F766E]">
                              {item.remaining_periods}
                            </td>
                          </tr>
                        ))}

                        {globalCoursesBySemester.length === 0 && (
                          <tr>
                            <td colSpan="6" className="px-4 py-8 text-center text-sm text-[#5F706A]">
                              No course summary is available.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* GLOBAL GENERATED ENTRIES */}
                <div>
                  <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <h4 className="text-sm font-extrabold text-[#0A1714]">
                      Generated Timetable Entries
                    </h4>

                    <span className="w-fit rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-xs font-bold text-[#0F766E]">
                      {globalEntries.length} new entries
                    </span>
                  </div>

                  <div className="max-h-[520px] overflow-auto rounded-2xl border border-[#E2EBE7]">
                    <table className="w-full min-w-[1100px] text-left text-sm">
                      <thead className="sticky top-0 z-10 bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                        <tr>
                          <th className="px-4 py-3">Batch</th>
                          <th className="px-4 py-3">Semester</th>
                          <th className="px-4 py-3">Day</th>
                          <th className="px-4 py-3">Time</th>
                          <th className="px-4 py-3">Course</th>
                          <th className="px-4 py-3">Faculty</th>
                          <th className="px-4 py-3">Room</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#E7EFEA] bg-white">
                        {globalEntries.map((entry, index) => (
                          <tr
                            key={`${entry.batch_id}-${entry.course_id}-${entry.day_of_week}-${entry.start_time}-${index}`}
                            className="transition-colors hover:bg-[#F7FCF9]"
                          >
                            <td className="px-4 py-3 font-bold text-[#0A1714]">
                              {entry.batch_name || `Batch ${entry.batch_id}`}
                            </td>

                            <td className="px-4 py-3 text-[#52635D]">
                              {entry.semester
                                ? `Semester ${entry.semester}`
                                : '-'}
                            </td>

                            <td className="px-4 py-3">
                              <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-xs font-bold text-[#0F766E]">
                                {entry.day_of_week}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#52635D]">
                              {formatTime(entry.start_time)}
                              {' - '}
                              {formatTime(entry.end_time)}
                            </td>

                            <td className="px-4 py-3">
                              <p className="font-bold text-[#0A1714]">
                                {entry.course_code}
                              </p>
                              <p className="mt-0.5 text-xs text-[#697D76]">
                                {entry.course_name}
                              </p>
                            </td>

                            <td className="px-4 py-3 font-medium text-[#52635D]">
                              {entry.faculty_name || `Faculty ${entry.faculty_id}`}
                            </td>

                            <td className="px-4 py-3 text-[#52635D]">
                              <p className="font-semibold text-[#0A1714]">
                                {entry.room_number
                                  ? `Room ${entry.room_number}`
                                  : `Room ${entry.classroom_id}`}
                              </p>
                              <p className="mt-0.5 text-xs text-[#697D76]">
                                {entry.room_type || ''}
                              </p>
                            </td>
                          </tr>
                        ))}

                        {globalEntries.length === 0 && (
                          <tr>
                            <td colSpan="7" className="px-4 py-10 text-center text-sm text-[#5F706A]">
                              No new entries are required for this academic year.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* SAVE GLOBAL TIMETABLE */}
                <div className="flex flex-col gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-[#92400E]">
                      Review before saving
                    </p>

                    <p className="mt-1 text-xs font-medium text-[#B45309]">
                      Saving recalculates the timetable on the server.
                      Existing timetable entries are retained.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleGlobalGenerate}
                    disabled={
                      globalSaving ||
                      globalLoading ||
                      globalEntries.length === 0
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {globalSaving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}

                    {globalSaving
                      ? 'Saving Global Timetable...'
                      : 'Generate and Save Global Timetable'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SINGLE-BATCH TIMETABLE BUILDER */}
      {bulkOpen && (
        <div className="overflow-hidden rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <SpotlightBanner className="p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <WandSparkles className="text-[#A3E635]" size={21} />

                  <h2 className="text-lg font-extrabold tracking-tight text-white">
                    Weekly Timetable Builder
                  </h2>
                </div>

                <p className="mt-1 text-sm text-[#A7BDB5]">
                  Select a batch and generate its weekly schedule.
                  Faculty and classrooms are assigned automatically.
                </p>
              </div>

              <button
                type="button"
                onClick={resetBulkBuilder}
                disabled={bulkLoading || bulkSaving}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/15 disabled:opacity-50"
              >
                <RotateCcw size={15} />
                Reset
              </button>
            </div>
          </SpotlightBanner>

          <div className="space-y-6 p-5 sm:p-6">
            {bulkError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
                <span>{bulkError}</span>
              </div>
            )}

            {bulkSuccess && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-3.5 text-sm font-semibold text-[#15803D]"
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#16A34A]" />
                <span>{bulkSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                  Select Batch *
                </label>

                <select
                  value={bulkBatchId}
                  onChange={(e) => handleBulkBatchChange(e.target.value)}
                  disabled={bulkLoading || bulkSaving}
                  className={controlClass}
                >
                  <option value="">Choose a batch</option>

                  {options.batches.map((batch) => (
                    <option
                      key={batch.batch_id}
                      value={batch.batch_id}
                    >
                      {batch.batch_name} — {batch.program_name}, Semester {batch.semester}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                  Academic Year
                </label>

                <input
                  type="text"
                  readOnly
                  value={selectedBatch?.academic_year || ''}
                  placeholder="Automatically selected from batch"
                  className="w-full rounded-2xl border border-[#E2EBE7] bg-[#F2F6F4] px-3.5 py-2.5 text-sm font-semibold text-[#5F706A]"
                />
              </div>
            </div>

            {selectedBatch && (
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4]/70 p-4 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">Program</p>
                  <p className="mt-1 text-sm font-bold text-[#0A1714]">
                    {selectedBatch.program_name}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">Semester</p>
                  <p className="mt-1 text-sm font-bold text-[#0A1714]">
                    {selectedBatch.semester}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">Section</p>
                  <p className="mt-1 text-sm font-bold text-[#0A1714]">
                    {selectedBatch.section}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">Batch Capacity</p>
                  <p className="mt-1 text-sm font-bold text-[#0A1714]">
                    {selectedBatch.capacity}
                  </p>
                </div>
              </div>
            )}

            {selectedBatch && (
              <div>
                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-extrabold text-[#0A1714]">
                      Curriculum Subjects
                    </h3>

                    <p className="mt-0.5 text-xs text-[#5F706A]">
                      Subjects are loaded from the selected batch's program and semester.
                    </p>
                  </div>

                  <span className="w-fit rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#15803D]">
                    {bulkCourses.length} Subjects
                  </span>
                </div>

                {bulkCourses.length === 0 ? (
                  <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-sm font-medium text-[#B45309]">
                    No subjects were found for this program and semester.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                        <tr>
                          <th className="px-4 py-3">Subject</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Weekly Periods</th>
                          <th className="px-4 py-3">Faculty</th>
                          <th className="px-4 py-3">Room Assignment</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#E7EFEA] bg-white">
                        {bulkCourses.map((course) => (
                          <tr
                            key={course.course_id}
                            className="transition-colors hover:bg-[#F7FCF9]"
                          >
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#0A1714]">
                                {course.course_code}
                              </p>
                              <p className="mt-0.5 text-xs text-[#697D76]">
                                {course.course_name}
                              </p>
                            </td>

                            <td className="px-4 py-3">
                              <span className="rounded-full border border-[#CBE6D8] bg-[#F8FBF9] px-2.5 py-1 text-xs font-bold text-[#163029]">
                                {course.course_type}
                              </span>
                            </td>

                            <td className="px-4 py-3 font-semibold text-[#0A1714]">
                              {course.weekly_periods}
                            </td>

                            <td className="px-4 py-3 text-xs font-medium text-[#52635D]">
                              {course.faculty_name || 'Default course faculty'}
                            </td>

                            <td className="px-4 py-3 text-xs font-medium text-[#52635D]">
                              {course.course_type === 'Theory' || course.course_type === 'Project'
                                ? 'Batch permanent classroom'
                                : course.course_type === 'Practical'
                                  ? 'Suitable available laboratory'
                                  : course.course_type === 'Seminar'
                                    ? 'Available seminar hall'
                                    : 'Automatically selected'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {selectedBatch && (
              <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#163029]">
                  Scheduling Configuration
                </h3>

                <div className="mt-3 grid grid-cols-1 gap-2 text-xs font-medium text-[#52635D] sm:grid-cols-2">
                  <p>• Working days: Monday to Friday</p>
                  <p>• Six periods per day</p>
                  <p>• Each period: 55 minutes</p>
                  <p>• Lunch break: 11:45 AM – 12:15 PM</p>
                  <p>• Practical sessions: Two consecutive periods</p>
                  <p>• Unused periods remain free for self-study</p>
                </div>

                <div className="mt-4 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs font-semibold text-[#15803D]">
                  The system checks faculty, room and batch conflicts before producing the preview.
                </div>
              </div>
            )}

            {selectedBatch && (
              <div className="flex flex-col gap-3 border-t border-dashed border-[#DCE7E2] pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-medium text-[#5F706A]">
                  Review the automatically generated schedule before saving it.
                </p>

                <button
                  type="button"
                  onClick={handleBulkPreview}
                  disabled={
                    bulkLoading ||
                    bulkSaving ||
                    bulkCourses.length === 0
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {bulkLoading ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <WandSparkles size={17} />
                  )}

                  {bulkLoading
                    ? 'Generating Preview...'
                    : 'Generate Timetable Preview'}
                </button>
              </div>
            )}

            {bulkPreview && (
              <div className="space-y-5 border-t border-dashed border-[#DCE7E2] pt-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Eye size={19} className="text-[#16A34A]" />
                      <h3 className="text-lg font-extrabold text-[#0A1714]">
                        Timetable Preview
                      </h3>
                    </div>

                    <p className="mt-0.5 text-sm text-[#5F706A]">
                      {bulkPreview.batch?.batch_name || selectedBatch?.batch_name}
                    </p>
                  </div>

                  <span className="w-fit rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#15803D]">
                    Preview Generated
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                    <p className="text-xs font-semibold text-[#5F706A]">Scheduled Periods</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
                      {previewStats.total}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                    <p className="text-xs font-semibold text-[#5F706A]">Subjects Scheduled</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
                      {previewStats.subjects}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                    <p className="text-xs font-semibold text-[#5F706A]">Working Days Used</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
                      {previewStats.days}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
                  <table className="w-full min-w-[1000px] text-left text-sm">
                    <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                      <tr>
                        <th className="px-4 py-3">Day</th>
                        <th className="px-4 py-3">Time</th>
                        <th className="px-4 py-3">Subject</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Faculty</th>
                        <th className="px-4 py-3">Classroom</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#E7EFEA] bg-white">
                      {previewEntries.map((entry, index) => {
                        const course = getPreviewCourse(entry.course_id)
                        const faculty = getPreviewFaculty(entry.faculty_id)
                        const classroom = getPreviewClassroom(entry.classroom_id)

                        const facultyDisplay =
                          entry.faculty_name ||
                          (faculty
                            ? `${faculty.first_name} ${faculty.last_name || ''}`.trim()
                            : `Faculty ${entry.faculty_id}`)

                        const classroomDisplay =
                          entry.classroom_name ||
                          (classroom
                            ? `${classroom.building_name || ''} ${classroom.room_number ? `- Room ${classroom.room_number}` : ''}`.trim()
                            : `Room ${entry.classroom_id}`)

                        return (
                          <tr
                            key={`${entry.day_of_week}-${entry.start_time}-${index}`}
                            className="transition-colors hover:bg-[#F7FCF9]"
                          >
                            <td className="px-4 py-3">
                              <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-xs font-bold text-[#0F766E]">
                                {entry.day_of_week}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#52635D]">
                              {formatTime(entry.start_time)}
                              {' - '}
                              {formatTime(entry.end_time)}
                            </td>

                            <td className="px-4 py-3">
                              <p className="font-bold text-[#0A1714]">
                                {entry.course_code || course?.course_code || `Course ${entry.course_id}`}
                              </p>
                              <p className="mt-0.5 text-xs text-[#697D76]">
                                {entry.course_name || course?.course_name || ''}
                              </p>
                            </td>

                            <td className="px-4 py-3">
                              <span className="rounded-full border border-[#CBE6D8] bg-[#F8FBF9] px-2.5 py-1 text-xs font-bold text-[#163029]">
                                {entry.course_type || course?.course_type || '-'}
                              </span>
                            </td>

                            <td className="px-4 py-3 font-medium text-[#52635D]">
                              {facultyDisplay}
                            </td>

                            <td className="px-4 py-3 text-[#52635D]">
                              <p className="font-semibold text-[#0A1714]">{classroomDisplay}</p>
                              {entry.room_type && (
                                <p className="mt-0.5 text-xs text-[#697D76]">
                                  {entry.room_type}
                                </p>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h4 className="mb-3 text-sm font-extrabold text-[#0A1714]">
                    Weekly Schedule Overview
                  </h4>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
                    {WORKING_DAYS.map((day) => {
                      const dayEntries = previewEntries.filter(
                        (entry) => entry.day_of_week === day
                      )

                      return (
                        <div
                          key={day}
                          className="overflow-hidden rounded-2xl border border-[#E2EBE7] bg-white"
                        >
                          <div className="border-b border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5">
                            <h5 className="text-sm font-extrabold text-[#15803D]">
                              {day}
                            </h5>
                            <p className="text-xs font-semibold text-[#16A34A]">
                              {dayEntries.length} periods
                            </p>
                          </div>

                          <div className="space-y-2 p-3">
                            {dayEntries.length === 0 ? (
                              <p className="py-4 text-center text-xs font-medium text-[#8FA39C]">
                                No classes
                              </p>
                            ) : (
                              dayEntries.map((entry, index) => {
                                const course = getPreviewCourse(entry.course_id)

                                return (
                                  <div
                                    key={`${entry.start_time}-${index}`}
                                    className="rounded-xl border border-[#E7EFEA] bg-[#F8FBF9] p-2.5"
                                  >
                                    <p className="text-xs font-bold text-[#0A1714]">
                                      {entry.course_code || course?.course_code || `Course ${entry.course_id}`}
                                    </p>

                                    <p className="mt-1 text-[11px] font-medium text-[#5F706A]">
                                      {formatTime(entry.start_time)} – {formatTime(entry.end_time)}
                                    </p>

                                    {entry.classroom_name && (
                                      <p className="mt-1 text-[11px] font-semibold text-[#0F766E]">
                                        {entry.classroom_name}
                                      </p>
                                    )}
                                  </div>
                                )
                              })
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-[#92400E]">
                      Review before saving
                    </p>

                    <p className="mt-1 text-xs font-medium text-[#B45309]">
                      Saving will create all {previewStats.total} timetable
                      entries for this batch. Existing schedules will not be overwritten.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleBulkSave}
                    disabled={bulkSaving || bulkLoading}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {bulkSaving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}

                    {bulkSaving ? 'Saving Timetable...' : 'Save Weekly Timetable'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SELECTIVE BULK TIMETABLE MANAGEMENT */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/60 p-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <ListChecks size={18} />
            </div>

            <h2 className="text-lg font-extrabold text-[#0A1714]">
              Selective Bulk Timetable Management
            </h2>
          </div>

          <p className="mt-1 text-sm text-[#5F706A]">
            Filter timetable entries and select only the specific records
            that should be deleted.
          </p>
        </div>

        <div className="p-5">
          <BulkTimetableManagement
            academicYears={options.academic_years}
          />
        </div>
      </div>

      {/* SUCCESS MESSAGE */}
      {success && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 text-sm font-semibold text-[#15803D]"
        >
          <CheckCircle2 size={18} className="shrink-0 text-[#16A34A]" />
          <span>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Dismiss success"
            className="ml-auto rounded-lg p-1 hover:bg-[#DCFCE7]"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && !modalOpen && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="ml-auto rounded-lg p-1 hover:bg-red-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Scheduled Classes"
          value={stats.classes}
          icon={CalendarDays}
          color="bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]"
          ribbon="from-[#22C55E] via-[#4ADE80] to-[#16A34A]"
          hoverBorder="hover:border-[#4ADE80]"
          badge="Sessions"
          badgeClass="border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]"
        />

        <StatCard
          title="Faculty Scheduled"
          value={stats.faculty}
          icon={Users}
          color="bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]"
          ribbon="from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]"
          hoverBorder="hover:border-[#2DD4BF]"
          badge="Instructors"
          badgeClass="border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]"
        />

        <StatCard
          title="Classrooms Used"
          value={stats.classrooms}
          icon={Building2}
          color="bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]"
          ribbon="from-[#84CC16] via-[#A3E635] to-[#65A30D]"
          hoverBorder="hover:border-[#A3E635]"
          badge="Venues"
          badgeClass="border border-[#D9F99D] bg-[#F7FEE7] text-[#3F6212]"
        />

        <StatCard
          title="Courses Scheduled"
          value={stats.courses}
          icon={BookOpen}
          color="bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]"
          ribbon="from-[#F59E0B] via-[#FBBF24] to-[#D97706]"
          hoverBorder="hover:border-[#FBBF24]"
          badge="Curriculum"
          badgeClass="border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
        />
      </div>

      {/* FILTERS */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#15803D]">
            <Filter size={18} />
          </div>
          <h2 className="font-extrabold text-[#0A1714]">
            Filter Timetable
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#52635D]">
              Academic Year
            </label>

            <select
              value={filters.academic_year}
              onChange={(e) => updateFilter('academic_year', e.target.value)}
              className={controlClass}
            >
              <option value="">All Years</option>

              {options.academic_years.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#52635D]">
              Program
            </label>

            <select
              value={filters.program_id}
              onChange={(e) => updateFilter('program_id', e.target.value)}
              className={controlClass}
            >
              <option value="">All Programs</option>

              {programs.map((program) => (
                <option
                  key={program.program_id}
                  value={program.program_id}
                >
                  {program.program_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#52635D]">
              Semester
            </label>

            <select
              value={filters.semester}
              onChange={(e) => updateFilter('semester', e.target.value)}
              className={controlClass}
            >
              <option value="">All Semesters</option>

              {[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => (
                <option key={semester} value={semester}>
                  Semester {semester}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#52635D]">
              Day
            </label>

            <select
              value={filters.day_of_week}
              onChange={(e) => updateFilter('day_of_week', e.target.value)}
              className={controlClass}
            >
              <option value="">All Days</option>

              {DAYS.map((day) => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetFilters}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#163029] transition hover:bg-[#F0FDF4]"
            >
              <RefreshCw size={16} className="text-[#16A34A]" />
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* SEARCH & TIMETABLE TABLE */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex flex-col gap-4 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#0A1714]">
              Master Timetable Schedule
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-[#5F706A]">
              Showing {filteredTimetable.length} of {timetable.length} entries
            </p>
          </div>

          <div className="group relative w-full sm:w-80">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search course, faculty, room, batch..."
              className={`${controlClass} pl-10`}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm font-medium text-[#5F706A]">
            <Loader2 size={26} className="mx-auto mb-3 animate-spin text-[#16A34A]" />
            Loading timetable schedule...
          </div>
        ) : filteredTimetable.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
              <CalendarDays size={28} />
            </div>
            <p className="font-bold text-[#0A1714]">
              No timetable entries found
            </p>
            <p className="mt-1 text-sm text-[#5F706A]">
              Adjust your filters or add a new schedule entry.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                  <th className="px-5 py-3.5">Day & Time</th>
                  <th className="px-5 py-3.5">Course</th>
                  <th className="px-5 py-3.5">Batch & Program</th>
                  <th className="px-5 py-3.5">Faculty</th>
                  <th className="px-5 py-3.5">Classroom</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredTimetable.map((item) => (
                  <tr
                    key={item.timetable_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="inline-block rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-0.5 text-xs font-bold text-[#0F766E]">
                        {item.day_of_week}
                      </span>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#52635D]">
                        <Clock size={13} className="text-[#16A34A]" />
                        {formatTime(item.start_time)} – {formatTime(item.end_time)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                        {item.course_code}
                      </p>
                      <p className="mt-0.5 text-xs text-[#697D76]">
                        {item.course_name}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0A1714]">
                        {item.batch_name || '-'}
                      </p>
                      <p className="mt-0.5 text-xs text-[#697D76]">
                        {item.program_name || ''} {item.academic_year ? `(${item.academic_year})` : ''}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0A1714]">
                        {item.faculty_name || '-'}
                      </p>
                      {item.employee_id && (
                        <p className="mt-0.5 font-mono text-xs text-[#697D76]">
                          {item.employee_id}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0A1714]">
                        {item.room_number || '-'}
                      </p>
                      <p className="mt-0.5 text-xs text-[#697D76]">
                        {item.building_name || ''}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Edit entry"
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          disabled={deletingId === item.timetable_id}
                          title="Delete entry"
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingId === item.timetable_id ? (
                            <Loader2 size={17} className="animate-spin" />
                          ) : (
                            <Trash2 size={17} />
                          )}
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

      {/* CREATE / EDIT TIMETABLE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0A1714]/60 p-4 backdrop-blur-xs">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
            <SpotlightBanner className="px-6 py-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-white">
                    {editingId ? 'Edit Timetable Entry' : 'Add Timetable Entry'}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#A7BDB5]">
                    Configure course, classroom, day, time slot, and academic year.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close modal"
                  className="rounded-xl p-2 text-[#A7BDB5] transition-all hover:rotate-90 hover:bg-white/10 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
            </SpotlightBanner>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"
                >
                  <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-500" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                  Course *
                </label>
                <select
                  value={form.course_id}
                  onChange={(e) => updateForm('course_id', e.target.value)}
                  required
                  className={modalFieldClass}
                >
                  <option value="">Select course</option>
                  {options.courses.map((course) => (
                    <option key={course.course_id} value={course.course_id}>
                      {course.course_code} — {course.course_name}
                    </option>
                  ))}
                </select>
                {selectedCourse && (
                  <p className="mt-1.5 text-xs font-medium text-[#5F706A]">
                    Program: {selectedCourse.program_name} · Semester {selectedCourse.semester}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Classroom *
                  </label>
                  <select
                    value={form.classroom_id}
                    onChange={(e) => updateForm('classroom_id', e.target.value)}
                    required
                    className={modalFieldClass}
                  >
                    <option value="">Select classroom</option>
                    {uniqueClassrooms.map((room) => (
                      <option key={room.classroom_id} value={room.classroom_id}>
                        {room.room_number} {room.building_name ? `(${room.building_name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Day of Week *
                  </label>
                  <select
                    value={form.day_of_week}
                    onChange={(e) => updateForm('day_of_week', e.target.value)}
                    required
                    className={modalFieldClass}
                  >
                    {(options.days || DAYS).map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Start Time *
                  </label>
                  <input
                    type="time"
                    value={form.start_time}
                    onChange={(e) => updateForm('start_time', e.target.value)}
                    required
                    className={modalFieldClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    End Time *
                  </label>
                  <input
                    type="time"
                    value={form.end_time}
                    onChange={(e) => updateForm('end_time', e.target.value)}
                    required
                    className={modalFieldClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Academic Year *
                  </label>
                  <input
                    type="text"
                    value={form.academic_year}
                    onChange={(e) => updateForm('academic_year', e.target.value)}
                    placeholder="e.g. 2026-27"
                    required
                    className={modalFieldClass}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-dashed border-[#DCE7E2] pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-60"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Entry'
                      : 'Create Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Timetable