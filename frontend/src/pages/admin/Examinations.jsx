import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Plus,
  Search,
  CalendarDays,
  ClipboardList,
  Clock,
  Pencil,
  Trash2,
  Eye,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Building2,
  Lock,
  Unlock,
  Send,
  Users,
  Sparkles,
} from 'lucide-react'

import {
  getExaminations,
  getExaminationById,
  getExaminationOptions,
  getExaminationCourses,
  createExamination,
  updateExamination,
  deleteExamination,
  createExamSchedule,
  createBulkExamSchedules,
  autoGenerateExamSchedules,
  updateExamSchedule,
  deleteExamSchedule,
  publishExamination,
  unpublishExamination,
} from '../../services/examinationService'

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const EXAM_TYPES = [
  { value: 'CA1', label: 'CA1', duration: 60 },
  { value: 'CA2', label: 'CA2', duration: 60 },
  { value: 'CA3', label: 'CA3', duration: 60 },
  { value: 'Midterm', label: 'Midterm', duration: 90 },
  { value: 'Endterm', label: 'Endterm', duration: 180 },
]

const LEGACY_EXAM_TYPES = [
  { value: 'Internal', label: 'Internal', duration: 60 },
  { value: 'End Semester', label: 'End Semester', duration: 180 },
  { value: 'Practical', label: 'Practical', duration: 60 },
]

const ALL_EXAM_TYPES = [...EXAM_TYPES, ...LEGACY_EXAM_TYPES]

const getExamDuration = (type) =>
  ALL_EXAM_TYPES.find((item) => item.value === type)?.duration || 60

const EMPTY_EXAMINATION = {
  examination_type: 'CA1',
  academic_year: '',
  program_id: '',
  semester: '',
  start_date: '',
  end_date: '',
}

const EMPTY_SCHEDULE = {
  course_id: '',
  classroom_id: '',
  exam_date: '',
  start_time: '09:00',
  end_time: '',
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const formatDate = (value) => {
  if (!value) return '—'

  return new Date(`${String(value).slice(0, 10)}T00:00:00`)
    .toLocaleDateString('en-IN', {
      day: '2-digit',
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
    hour12: true,
  })
}

const calculateEndTime = (startTime, duration) => {
  if (!startTime) return ''

  const [hours, minutes] = startTime.split(':').map(Number)
  const totalMinutes = hours * 60 + minutes + duration

  if (totalMinutes >= 24 * 60) return ''

  const endHours = Math.floor(totalMinutes / 60)
  const endMinutes = totalMinutes % 60

  return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`
}

const getErrorMessage = (err, fallback) => {
  const detail = err.response?.data?.detail

  if (typeof detail === 'string') return detail

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(', ')
  }

  return fallback
}

const normalizeCourses = (response) => {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.courses)) return response.courses
  if (Array.isArray(response?.data?.courses)) return response.data.courses
  return []
}

const isPublished = (exam) =>
  String(exam?.schedule_status || 'Draft').toLowerCase() === 'published'

const getRoomAllocations = (schedule) =>
  schedule.room_allocations ||
  schedule.rooms ||
  schedule.classroom_allocations ||
  []

const getRoomLabel = (room) => {
  const building = room.building_name || room.building || ''
  const roomNumber = room.room_number || room.classroom_number || ''

  return (
    [building, roomNumber ? `Room ${roomNumber}` : '']
      .filter(Boolean)
      .join(' - ') || `Classroom ${room.classroom_id || ''}`
  )
}

const getEligibleRooms = (classrooms = []) =>
  classrooms.filter((room) => {
    const purpose = room.room_purpose

    return (
      !purpose ||
      purpose === 'Examination' ||
      purpose === 'Both'
    )
  })

// --------------------------------------------------
// PROGRAM SEMESTER CONFIGURATION
// --------------------------------------------------

const getProgramSemesterCount = (program) => {
  if (!program) return 0

  // Prefer semester count supplied by the backend, if available.
  const configuredCount =
    program.total_semesters ??
    program.duration_semesters ??
    program.semester_count

  if (
    configuredCount !== undefined &&
    configuredCount !== null &&
    Number(configuredCount) > 0
  ) {
    return Number(configuredCount)
  }

  const programIdentifier = [
    program.program_code || '',
    program.program_name || '',
  ]
    .join(' ')
    .toUpperCase()
    .replace(/[.\s_-]/g, '')

  if (programIdentifier.includes('MTECH')) {
    return 4
  }

  if (programIdentifier.includes('BTECH')) {
    return 8
  }

  return 0
}

const getSemesterOptions = (semesterCount) =>
  Array.from(
    { length: semesterCount },
    (_, index) => index + 1
  )

// --------------------------------------------------
// REUSABLE UI
// --------------------------------------------------

function Modal({ title, onClose, children, size = 'max-w-2xl' }) {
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

const inputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20 disabled:cursor-not-allowed disabled:bg-[#EDF2F0] disabled:text-[#8FA39C]'

function StatusBadge({ status }) {
  const published =
    String(status || 'Draft').toLowerCase() === 'published'

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
        published
          ? 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'
          : 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
      }`}
    >
      {published ? <Lock size={12} /> : <Pencil size={12} />}
      {published ? 'Published' : 'Draft'}
    </span>
  )
}

function DurationBadge({ type }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-1 text-xs font-bold text-[#0F766E]">
      <Clock size={12} />
      {getExamDuration(type)} min
    </span>
  )
}

// --------------------------------------------------
// EXAMINATION FORM
// --------------------------------------------------

function ExaminationForm({
  initialData,
  options,
  onSubmit,
  onCancel,
  loading,
}) {
  const [form, setForm] = useState({
    ...EMPTY_EXAMINATION,
    ...(initialData || {}),
  })

  const programs = options?.programs || []

  const duration = getExamDuration(form.examination_type)

  const selectedProgram = programs.find(
    (program) =>
      Number(program.program_id) === Number(form.program_id)
  )

  const semesterCount = getProgramSemesterCount(selectedProgram)

  const semesterOptions = getSemesterOptions(semesterCount)

  const handleChange = (event) => {
    const { name, value } = event.target

    if (name === 'program_id') {
      const newProgram = programs.find(
        (program) =>
          Number(program.program_id) === Number(value)
      )

      const newSemesterCount = getProgramSemesterCount(newProgram)

      setForm((previous) => ({
        ...previous,
        program_id: value,
        semester:
          Number(previous.semester) <= newSemesterCount
            ? previous.semester
            : '',
      }))

      return
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!semesterCount) {
      window.alert(
        'Unable to determine the semester count for the selected program.'
      )
      return
    }

    if (
      Number(form.semester) < 1 ||
      Number(form.semester) > semesterCount
    ) {
      window.alert(
        `Please select a valid semester between 1 and ${semesterCount}.`
      )
      return
    }

    onSubmit({
      ...form,
      program_id: Number(form.program_id),
      semester: Number(form.semester),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Examination Type">
          <select
            name="examination_type"
            value={form.examination_type}
            onChange={handleChange}
            className={inputClass}
            required
          >
            {EXAM_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label} ({type.duration} minutes)
              </option>
            ))}

            {initialData &&
              LEGACY_EXAM_TYPES.some(
                (type) =>
                  type.value === initialData.examination_type
              ) && (
                <optgroup label="Existing legacy type">
                  {LEGACY_EXAM_TYPES
                    .filter(
                      (type) =>
                        type.value === initialData.examination_type
                    )
                    .map((type) => (
                      <option
                        key={type.value}
                        value={type.value}
                      >
                        {type.label} ({type.duration} minutes)
                      </option>
                    ))}
                </optgroup>
              )}
          </select>
        </FormField>

        <FormField label="Program">
          <select
            name="program_id"
            value={form.program_id}
            onChange={handleChange}
            className={inputClass}
            required
          >
            <option value="">Select program</option>

            {programs.map((program) => (
              <option
                key={program.program_id}
                value={program.program_id}
              >
                {program.program_code
                  ? `${program.program_code} - ${program.program_name}`
                  : program.program_name}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5">
        <p className="text-sm font-bold text-[#0A1714]">
          Examination name will be generated automatically
        </p>

        <p className="mt-1 text-xs text-[#15803D]">
          The system uses the examination type, program, semester
          and academic year to generate the examination name.
        </p>
      </div>

      <div className="rounded-2xl border border-[#99F6E4] bg-[#F0FDFA] p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-[#0A1714]">
            Examination duration
          </span>

          <span className="text-lg font-extrabold text-[#0F766E]">
            {duration} minutes
          </span>
        </div>

        <p className="mt-1 text-xs text-[#0F766E]">
          The system calculates the end time automatically from
          the selected examination type.
        </p>
      </div>

      <FormField label="Semester">
        <select
          name="semester"
          value={form.semester}
          onChange={handleChange}
          className={inputClass}
          required
          disabled={!form.program_id || semesterCount === 0}
        >
          <option value="">Select semester</option>

          {semesterOptions.map((semester) => (
            <option key={semester} value={semester}>
              Semester {semester}
            </option>
          ))}
        </select>

        {!form.program_id && (
          <p className="mt-1.5 text-xs text-[#5F706A]">
            Select a program to view its available semesters.
          </p>
        )}

        {form.program_id && semesterCount === 0 && (
          <p className="mt-1.5 text-xs font-semibold text-[#B45309]">
            Semester configuration is unavailable for this program.
          </p>
        )}

        {semesterCount > 0 && (
          <p className="mt-1.5 text-xs text-[#5F706A]">
            This program has {semesterCount} semesters.
          </p>
        )}
      </FormField>

      <FormField label="Academic Year">
        <input
          name="academic_year"
          value={form.academic_year}
          onChange={handleChange}
          className={inputClass}
          placeholder="e.g. 2026-2027"
          required
          minLength={4}
          maxLength={20}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Start Date">
          <input
            type="date"
            name="start_date"
            value={form.start_date}
            onChange={handleChange}
            className={inputClass}
            required
          />
        </FormField>

        <FormField label="End Date">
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

      <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4]/70 p-3 text-xs font-medium text-[#15803D]">
        All courses belonging to the selected program and semester
        will be included in this examination.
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
            programs.length === 0 ||
            semesterCount === 0
          }
          className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Examination'}
        </button>
      </div>
    </form>
  )
}

// --------------------------------------------------
// BULK SCHEDULE FORM
// --------------------------------------------------

function BulkScheduleForm({
  examination,
  courses,
  classrooms,
  onSubmit,
  onCancel,
  loading,
}) {
  const duration = getExamDuration(examination.examination_type)

  const [schedules, setSchedules] = useState(() =>
    courses.map((course) => {
      const startTime = '09:00'

      return {
        course_id: Number(course.course_id),
        classroom_id: '',
        exam_date: examination.start_date || '',
        start_time: startTime,
        end_time: calculateEndTime(startTime, duration),
      }
    })
  )

  const updateSchedule = (courseId, field, value) => {
    setSchedules((previous) =>
      previous.map((schedule) => {
        if (schedule.course_id !== Number(courseId)) {
          return schedule
        }

        const updated = { ...schedule, [field]: value }

        if (field === 'start_time') {
          updated.end_time = calculateEndTime(value, duration)
        }

        return updated
      })
    )
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const incomplete = schedules.some(
      (schedule) =>
        !schedule.classroom_id ||
        !schedule.exam_date ||
        !schedule.start_time ||
        !schedule.end_time
    )

    if (incomplete) {
      window.alert(
        'Please complete the date, time and classroom for every course.'
      )
      return
    }

    const invalidTime = schedules.some(
      (schedule) =>
        !schedule.end_time ||
        schedule.end_time <= schedule.start_time
    )

    if (invalidTime) {
      window.alert('An examination cannot extend beyond midnight.')
      return
    }

    onSubmit(
      schedules.map((schedule) => ({
        ...schedule,
        classroom_id: Number(schedule.classroom_id),
      }))
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-2xl border border-[#86EFAC] bg-gradient-to-r from-[#F0FDF4] to-[#ECFCCB]/60 p-4 text-sm text-[#163029]">
        <p className="font-extrabold text-[#0A1714]">
          {examination.examination_name}
        </p>

        <p className="mt-1 font-medium">
          {examination.program_name || 'Selected Program'}
          {' · '}Semester {examination.semester}
          {' · '}{examination.academic_year}
        </p>

        <p className="mt-1 text-xs text-[#52635D]">
          {formatDate(examination.start_date)} – {formatDate(examination.end_date)}
        </p>

        <p className="mt-2 font-bold text-[#15803D]">
          {courses.length} course(s) · {duration} minutes per examination
        </p>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBE6D8] bg-[#F8FBF9] p-8 text-center text-sm text-[#5F706A]">
          No courses were found for this program and semester.
        </div>
      ) : (
        <div className="space-y-4">
          {courses.map((course, index) => {
            const schedule = schedules.find(
              (item) =>
                item.course_id === Number(course.course_id)
            )

            if (!schedule) return null

            return (
              <div
                key={course.course_id}
                className="rounded-2xl border border-[#E2EBE7] bg-white p-4 shadow-2xs"
              >
                <div className="mb-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                    COURSE {index + 1}
                  </p>

                  <p className="mt-1 font-bold text-[#0A1714]">
                    {course.course_code} - {course.course_name}
                  </p>

                  {course.credits && (
                    <p className="mt-1 text-xs text-[#697D76]">
                      {course.credits} credits
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField label="Examination Date">
                    <input
                      type="date"
                      value={schedule.exam_date}
                      onChange={(event) =>
                        updateSchedule(
                          course.course_id,
                          'exam_date',
                          event.target.value
                        )
                      }
                      min={examination.start_date}
                      max={examination.end_date}
                      className={inputClass}
                      required
                    />
                  </FormField>

                  <FormField label="Examination Room">
                    <select
                      value={schedule.classroom_id}
                      onChange={(event) =>
                        updateSchedule(
                          course.course_id,
                          'classroom_id',
                          event.target.value
                        )
                      }
                      className={inputClass}
                      required
                    >
                      <option value="">Select examination room</option>

                      {classrooms.map((room) => (
                        <option
                          key={room.classroom_id}
                          value={room.classroom_id}
                        >
                          {getRoomLabel(room)} ({room.room_type}, Capacity: {room.capacity})
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="Start Time">
                    <input
                      type="time"
                      value={schedule.start_time}
                      onChange={(event) =>
                        updateSchedule(
                          course.course_id,
                          'start_time',
                          event.target.value
                        )
                      }
                      className={inputClass}
                      required
                    />
                  </FormField>

                  <FormField label="Automatically Calculated End Time">
                    <input
                      type="time"
                      value={schedule.end_time}
                      className={`${inputClass} bg-[#EDF2F0]`}
                      readOnly
                    />
                  </FormField>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs font-medium text-[#B45309]">
        This manual scheduling form allocates one room per course.
        For courses requiring multiple rooms because of student strength,
        use automatic scheduling.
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
          disabled={loading || courses.length === 0}
          className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-50"
        >
          {loading ? 'Saving All Schedules...' : 'Save All Schedules'}
        </button>
      </div>
    </form>
  )
}

// --------------------------------------------------
// INDIVIDUAL SCHEDULE FORM
// --------------------------------------------------

function ScheduleForm({
  examination,
  options,
  initialData,
  existingSchedules = [],
  onSubmit,
  onCancel,
  loading,
}) {
  const duration = getExamDuration(examination.examination_type)

  const [form, setForm] = useState(() => {
    const initial = {
      ...EMPTY_SCHEDULE,
      ...(initialData || {}),
    }

    if (initial.start_time) {
      initial.end_time = calculateEndTime(
        initial.start_time,
        duration
      )
    }

    return initial
  })

  const eligibleCourses = useMemo(() => {
    return (options?.courses || []).filter(
      (course) =>
        Number(course.semester) === Number(examination.semester) &&
        Number(course.program_id) === Number(examination.program_id)
    )
  }, [
    options,
    examination.semester,
    examination.program_id,
  ])

  const availableCourses = eligibleCourses.filter((course) => {
    if (
      initialData &&
      Number(initialData.course_id) === Number(course.course_id)
    ) {
      return true
    }

    return !existingSchedules.some(
      (schedule) =>
        Number(schedule.course_id) === Number(course.course_id)
    )
  })

  const rooms = getEligibleRooms(options?.classrooms || [])

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => {
      const updated = { ...previous, [name]: value }

      if (name === 'start_time') {
        updated.end_time = calculateEndTime(value, duration)
      }

      return updated
    })
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    if (!form.end_time) {
      window.alert('The calculated end time exceeds midnight.')
      return
    }

    onSubmit({
      course_id: Number(form.course_id),
      classroom_id: Number(form.classroom_id),
      exam_date: form.exam_date,
      start_time: form.start_time,
      end_time: form.end_time,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-2xl border border-[#86EFAC] bg-gradient-to-r from-[#F0FDF4] to-[#ECFCCB]/60 p-3.5 text-sm text-[#163029]">
        <p className="font-extrabold text-[#0A1714]">
          {examination.examination_name}
        </p>

        <p className="mt-1 font-medium">
          Semester {examination.semester} · {examination.academic_year}
        </p>

        <p className="text-xs text-[#52635D]">
          {formatDate(examination.start_date)} – {formatDate(examination.end_date)}
        </p>

        <p className="mt-2 font-bold text-[#15803D]">
          Duration: {duration} minutes
        </p>
      </div>

      <FormField label="Course">
        <select
          name="course_id"
          value={form.course_id}
          onChange={handleChange}
          className={inputClass}
          required
        >
          <option value="">Select course</option>

          {availableCourses.map((course) => (
            <option
              key={course.course_id}
              value={course.course_id}
            >
              {course.course_code} - {course.course_name}
            </option>
          ))}
        </select>

        {availableCourses.length === 0 && (
          <p className="mt-1.5 text-xs font-semibold text-[#B45309]">
            All eligible courses have already been scheduled.
          </p>
        )}
      </FormField>

      <FormField label="Examination Room">
        <select
          name="classroom_id"
          value={form.classroom_id}
          onChange={handleChange}
          className={inputClass}
          required
        >
          <option value="">Select examination room</option>

          {rooms.map((room) => (
            <option
              key={room.classroom_id}
              value={room.classroom_id}
            >
              {getRoomLabel(room)} ({room.room_type}, Capacity: {room.capacity})
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Examination Date">
        <input
          type="date"
          name="exam_date"
          value={form.exam_date}
          onChange={handleChange}
          min={examination.start_date}
          max={examination.end_date}
          className={inputClass}
          required
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Start Time">
          <input
            type="time"
            name="start_time"
            value={form.start_time}
            onChange={handleChange}
            className={inputClass}
            required
          />
        </FormField>

        <FormField label="Automatically Calculated End Time">
          <input
            type="time"
            value={form.end_time}
            className={`${inputClass} bg-[#EDF2F0]`}
            readOnly
          />
        </FormField>
      </div>

      <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs font-medium text-[#B45309]">
        This manual form allocates one room. Use automatic scheduling
        for courses that need to be split across multiple rooms.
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
            availableCourses.length === 0 ||
            rooms.length === 0
          }
          className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Schedule'}
        </button>
      </div>
    </form>
  )
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function Examinations() {
  const [examinations, setExaminations] = useState([])

  const [options, setOptions] = useState({
    programs: [],
    courses: [],
    classrooms: [],
    examination_types: [],
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [coursesLoading, setCoursesLoading] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [semesterFilter, setSemesterFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [programFilter, setProgramFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [modal, setModal] = useState('')
  const [selectedExamination, setSelectedExamination] = useState(null)
  const [selectedSchedule, setSelectedSchedule] = useState(null)

  const [examinationFormData, setExaminationFormData] = useState(null)
  const [scheduleFormData, setScheduleFormData] = useState(null)
  const [bulkCourses, setBulkCourses] = useState([])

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
  // LOAD DATA
  // --------------------------------------------------

  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const [examinationResponse, optionsResponse] =
        await Promise.all([
          getExaminations(),
          getExaminationOptions(),
        ])

      setExaminations(
        examinationResponse.examinations || []
      )

      setOptions({
        programs: optionsResponse.programs || [],
        courses: optionsResponse.courses || [],
        classrooms: getEligibleRooms(
          optionsResponse.classrooms || []
        ),
        examination_types:
          optionsResponse.examination_types || [],
      })
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Unable to load examination information.'
        )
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

  // --------------------------------------------------
  // FILTERS AND STATISTICS
  // --------------------------------------------------

  const selectedFilterProgram = useMemo(
    () =>
      options.programs.find(
        (program) =>
          Number(program.program_id) === Number(programFilter)
      ),
    [options.programs, programFilter]
  )

  const filterSemesterCount = useMemo(() => {
    if (programFilter) {
      return getProgramSemesterCount(selectedFilterProgram)
    }

    return Math.max(
      0,
      ...options.programs.map(getProgramSemesterCount)
    )
  }, [
    programFilter,
    selectedFilterProgram,
    options.programs,
  ])

  // Clear an invalid semester filter when the selected program changes.
  useEffect(() => {
    if (!semesterFilter || !programFilter) return

    const semesterCount = getProgramSemesterCount(
      selectedFilterProgram
    )

    if (
      semesterCount > 0 &&
      Number(semesterFilter) > semesterCount
    ) {
      setSemesterFilter('')
    }
  }, [
    programFilter,
    selectedFilterProgram,
    semesterFilter,
  ])

  const filteredExaminations = useMemo(() => {
    return examinations.filter((exam) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        exam.examination_name?.toLowerCase().includes(searchText) ||
        exam.academic_year?.toLowerCase().includes(searchText) ||
        exam.program_name?.toLowerCase().includes(searchText) ||
        exam.program_code?.toLowerCase().includes(searchText)

      const matchesType =
        !typeFilter || exam.examination_type === typeFilter

      const matchesSemester =
        !semesterFilter ||
        Number(exam.semester) === Number(semesterFilter)

      const matchesYear =
        !yearFilter || exam.academic_year === yearFilter

      const matchesProgram =
        !programFilter ||
        Number(exam.program_id) === Number(programFilter)

      const matchesStatus =
        !statusFilter ||
        (statusFilter === 'Published'
          ? isPublished(exam)
          : !isPublished(exam))

      return (
        matchesSearch &&
        matchesType &&
        matchesSemester &&
        matchesYear &&
        matchesProgram &&
        matchesStatus
      )
    })
  }, [
    examinations,
    search,
    typeFilter,
    semesterFilter,
    yearFilter,
    programFilter,
    statusFilter,
  ])

  const academicYears = useMemo(() => {
    return [
      ...new Set(
        examinations.map((exam) => exam.academic_year)
      ),
    ]
      .filter(Boolean)
      .sort()
      .reverse()
  }, [examinations])

  const stats = useMemo(
    () => ({
      total: examinations.length,

      scheduled: examinations.filter(
        (exam) => Number(exam.total_schedules) > 0
      ).length,

      pending: examinations.filter(
        (exam) => Number(exam.total_schedules) === 0
      ).length,

      schedules: examinations.reduce(
        (total, exam) =>
          total + Number(exam.total_schedules || 0),
        0
      ),

      published: examinations.filter(isPublished).length,

      drafts: examinations.filter(
        (exam) => !isPublished(exam)
      ).length,
    }),
    [examinations]
  )

  // --------------------------------------------------
  // MODAL HELPERS
  // --------------------------------------------------

  const closeModal = () => {
    setModal('')
    setSelectedSchedule(null)
    setExaminationFormData(null)
    setScheduleFormData(null)
    setBulkCourses([])
    setCoursesLoading(false)
  }

  // --------------------------------------------------
  // CREATE EXAMINATION
  // --------------------------------------------------

  const handleCreateExamination = async (data) => {
    setSaving(true)
    setError('')

    try {
      await createExamination(data)

      closeModal()

      showSuccess(
        'Examination created successfully as Draft. The examination name was generated automatically.'
      )

      await loadData()
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to create examination.')
      )
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // UPDATE EXAMINATION
  // --------------------------------------------------

  const handleUpdateExamination = async (data) => {
    if (!selectedExamination) return

    setSaving(true)
    setError('')

    try {
      await updateExamination(
        selectedExamination.examination_id,
        data
      )

      closeModal()

      showSuccess('Examination updated successfully.')

      await loadData()
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to update examination.')
      )
    } finally {
      setSaving(false)
    }
  }

  const openEditExamination = (exam) => {
    if (isPublished(exam)) {
      setError(
        'Unpublish this examination before editing it.'
      )
      return
    }

    setSelectedExamination(exam)

    setExaminationFormData({
      examination_type: exam.examination_type,
      academic_year: exam.academic_year,
      program_id: String(exam.program_id || ''),
      semester: String(exam.semester),
      start_date: String(exam.start_date).slice(0, 10),
      end_date: String(exam.end_date).slice(0, 10),
    })

    setModal('edit-examination')
  }

  // --------------------------------------------------
  // DELETE EXAMINATION
  // --------------------------------------------------

  const handleDeleteExamination = async (exam) => {
    if (isPublished(exam)) {
      setError(
        'Unpublish this examination before deleting it.'
      )
      return
    }

    const confirmed = window.confirm(
      `Delete "${exam.examination_name}"? Its schedules may also be removed.`
    )

    if (!confirmed) return

    setError('')

    try {
      await deleteExamination(exam.examination_id)

      showSuccess('Examination deleted successfully.')

      await loadData()
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to delete examination.')
      )
    }
  }

  // --------------------------------------------------
  // PUBLISH / UNPUBLISH
  // --------------------------------------------------

  const handlePublish = async (exam) => {
    const confirmed = window.confirm(
      `Publish "${exam.examination_name}"?\n\n` +
        'Students assigned to this examination will receive notifications containing their course, examination date, time and allocated room.'
    )

    if (!confirmed) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await publishExamination(
        exam.examination_id
      )

      const notificationCount = Number(
        response.notifications_sent || 0
      )

      showSuccess(
        `Examination published successfully. ${notificationCount} student notification(s) sent.`
      )

      await loadData()

      if (modal === 'view-examination') {
        await refreshSelectedExamination(
          exam.examination_id
        )
      }
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to publish examination.')
      )
    } finally {
      setSaving(false)
    }
  }

  const handleUnpublish = async (exam) => {
    const confirmed = window.confirm(
      `Unpublish "${exam.examination_name}"? Students will no longer see it as a published examination.`
    )

    if (!confirmed) return

    setSaving(true)
    setError('')

    try {
      await unpublishExamination(exam.examination_id)

      showSuccess('Examination unpublished successfully.')

      await loadData()

      if (modal === 'view-examination') {
        await refreshSelectedExamination(
          exam.examination_id
        )
      }
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to unpublish examination.')
      )
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // VIEW EXAMINATION
  // --------------------------------------------------

  const openViewExamination = async (exam) => {
    setSelectedExamination({
      examination: exam,
      schedules: [],
      total_schedules: Number(exam.total_schedules || 0),
    })

    setModal('view-examination')
    setError('')

    try {
      const response = await getExaminationById(
        exam.examination_id
      )

      setSelectedExamination(response)
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Unable to load examination details.'
        )
      )
    }
  }

  const refreshSelectedExamination = async (examinationId) => {
    const response = await getExaminationById(examinationId)
    setSelectedExamination(response)
  }

  // --------------------------------------------------
  // OPEN SCHEDULING
  // --------------------------------------------------

  const openAddSchedule = async (exam) => {
    if (isPublished(exam)) {
      setError(
        'Unpublish this examination before modifying its schedules.'
      )
      return
    }

    setSelectedExamination(exam)
    setBulkCourses([])
    setError('')
    setCoursesLoading(true)

    try {
      if (Number(exam.total_schedules) > 0) {
        setModal('add-single-schedule')
      } else {
        setModal('bulk-schedule')
      }

      const response = await getExaminationCourses(
        exam.examination_id
      )

      const courses = normalizeCourses(response)

      setBulkCourses(courses)

      if (courses.length === 0) {
        setError(
          'No courses were found for this examination program and semester.'
        )
      }
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to load examination courses.')
      )

      setModal('')
    } finally {
      setCoursesLoading(false)
    }
  }

  // --------------------------------------------------
  // AUTOMATIC SCHEDULING
  // --------------------------------------------------

  const handleAutoGenerateSchedules = async (exam) => {
    if (isPublished(exam)) {
      setError(
        'Unpublish this examination before generating schedules.'
      )
      return
    }

    const confirmed = window.confirm(
      `Automatically generate schedules for "${exam.examination_name}"?\n\n` +
        'The system will:\n' +
        '• Schedule all eligible courses.\n' +
        '• Use examination-purpose rooms only.\n' +
        '• Split courses across multiple rooms when required.\n' +
        '• Avoid room and student timetable conflicts.\n' +
        '• Skip weekends by default.\n\n' +
        'The generated schedules will remain Draft until published.'
    )

    if (!confirmed) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await autoGenerateExamSchedules(
        exam.examination_id,
        {
          include_weekends: false,
          sessions: ['09:00', '13:00'],
        }
      )

      const createdCount =
        response.created_schedules?.length ??
        response.total_schedules ??
        0

      showSuccess(
        `Automatic scheduling completed successfully. ${createdCount} course schedule(s) generated as Draft.`
      )

      await loadData()

      if (modal === 'view-examination') {
        await refreshSelectedExamination(
          exam.examination_id
        )
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Unable to generate examination schedules automatically.'
        )
      )
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // CREATE BULK SCHEDULES
  // --------------------------------------------------

  const handleCreateBulkSchedules = async (schedules) => {
    if (!selectedExamination?.examination_id) return

    setSaving(true)
    setError('')

    try {
      await createBulkExamSchedules(
        selectedExamination.examination_id,
        schedules
      )

      closeModal()

      showSuccess(
        `Successfully scheduled all ${schedules.length} courses as Draft.`
      )

      await loadData()
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Unable to create all examination schedules.'
        )
      )
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // EDIT SCHEDULE
  // --------------------------------------------------

  const openEditSchedule = (schedule) => {
    const exam = viewData?.examination

    if (isPublished(exam)) {
      setError(
        'Unpublish this examination before editing its schedules.'
      )
      return
    }

    setSelectedSchedule(schedule)

    setScheduleFormData({
      course_id: String(schedule.course_id),
      classroom_id: String(schedule.classroom_id || ''),
      exam_date: String(schedule.exam_date).slice(0, 10),
      start_time: schedule.start_time?.slice(0, 5),
      end_time: schedule.end_time?.slice(0, 5),
    })

    setModal('edit-schedule')
  }

  // --------------------------------------------------
  // CREATE INDIVIDUAL SCHEDULE
  // --------------------------------------------------

  const handleCreateSchedule = async (data) => {
    if (!selectedExamination?.examination_id) return

    setSaving(true)
    setError('')

    try {
      await createExamSchedule(
        selectedExamination.examination_id,
        data
      )

      closeModal()

      showSuccess(
        'Examination schedule created successfully.'
      )

      await loadData()
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Unable to create examination schedule.'
        )
      )
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // UPDATE SCHEDULE
  // --------------------------------------------------

  const handleUpdateSchedule = async (data) => {
    if (!selectedSchedule) return

    setSaving(true)
    setError('')

    const examinationId =
      selectedExamination?.examination?.examination_id

    try {
      await updateExamSchedule(
        selectedSchedule.exam_schedule_id,
        data
      )

      closeModal()

      showSuccess(
        'Examination schedule updated successfully.'
      )

      await loadData()

      if (examinationId) {
        await refreshSelectedExamination(examinationId)
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Unable to update examination schedule.'
        )
      )
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // DELETE SCHEDULE
  // --------------------------------------------------

  const handleDeleteSchedule = async (schedule) => {
    if (isPublished(viewData?.examination)) {
      setError(
        'Unpublish this examination before deleting its schedules.'
      )
      return
    }

    const confirmed = window.confirm(
      'Are you sure you want to delete this examination schedule?'
    )

    if (!confirmed) return

    setError('')

    const examinationId =
      selectedExamination?.examination?.examination_id

    try {
      await deleteExamSchedule(
        schedule.exam_schedule_id
      )

      showSuccess(
        'Examination schedule deleted successfully.'
      )

      if (examinationId) {
        await refreshSelectedExamination(examinationId)
      }

      await loadData()
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Unable to delete examination schedule.'
        )
      )
    }
  }

  const viewData = selectedExamination?.examination
    ? selectedExamination
    : null

  const statCards = [
    {
      label: 'Total Examinations',
      value: stats.total,
      icon: ClipboardList,
      color: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
      badge: 'Registry',
      badgeStyle: 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]',
    },
    {
      label: 'With Schedules',
      value: stats.scheduled,
      icon: CalendarDays,
      color: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
      badge: 'Timetabled',
      badgeStyle: 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]',
    },
    {
      label: 'Draft Examinations',
      value: stats.drafts,
      icon: Pencil,
      color: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hoverBorder: 'hover:border-[#FBBF24]',
      badge: 'In Progress',
      badgeStyle: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]',
    },
    {
      label: 'Published Examinations',
      value: stats.published,
      icon: Send,
      color: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
      badge: 'Live to Students',
      badgeStyle: 'bg-[#F7FEE7] text-[#3F6212] border border-[#D9F99D]',
    },
  ]

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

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
              Assessments & Halls
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Examination Management
            </h1>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage examinations, room allocations and publication.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? 'animate-spin' : ''}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => {
                setExaminationFormData(null)
                setSelectedExamination(null)
                setModal('add-examination')
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
            >
              <Plus size={18} />
              Create Examination
            </button>
          </div>
        </div>
      </div>

      {/* NOTIFICATIONS */}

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

      {/* STATISTICS */}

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
                  <Icon size={23} strokeWidth={2} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* FILTERS */}

      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="group relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search examinations..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={programFilter}
            onChange={(event) => setProgramFilter(event.target.value)}
            className={inputClass}
          >
            <option value="">All programs</option>

            {options.programs.map((program) => (
              <option
                key={program.program_id}
                value={program.program_id}
              >
                {program.program_code || program.program_name}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className={inputClass}
          >
            <option value="">All examination types</option>

            {EXAM_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}

            {LEGACY_EXAM_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label} (Legacy)
              </option>
            ))}
          </select>

          <select
            value={semesterFilter}
            onChange={(event) => setSemesterFilter(event.target.value)}
            className={inputClass}
          >
            <option value="">All semesters</option>

            {getSemesterOptions(filterSemesterCount).map((semester) => (
              <option key={semester} value={semester}>
                Semester {semester}
              </option>
            ))}
          </select>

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
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
          </select>
        </div>
      </div>

      {/* EXAMINATION TABLE */}

      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex items-center justify-between border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 px-5 py-4">
          <div>
            <h2 className="font-extrabold text-[#0A1714]">
              Examinations
            </h2>

            <p className="mt-0.5 text-xs font-medium text-[#5F706A]">
              {filteredExaminations.length} examination(s) found
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm font-medium text-[#5F706A]">
            <RefreshCw size={18} className="animate-spin text-[#16A34A]" />
            Loading examinations...
          </div>
        ) : filteredExaminations.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
              <ClipboardList size={28} />
            </div>

            <h3 className="mt-3 font-bold text-[#0A1714]">
              No examinations found
            </h3>

            <p className="mt-1 text-sm text-[#5F706A]">
              Create an examination or adjust your filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] text-left">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-5 py-3.5">Examination</th>
                  <th className="px-5 py-3.5">Program</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Duration</th>
                  <th className="px-5 py-3.5">Semester</th>
                  <th className="px-5 py-3.5">Academic Year</th>
                  <th className="px-5 py-3.5">Exam Period</th>
                  <th className="px-5 py-3.5">Schedules</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredExaminations.map((exam) => (
                  <tr
                    key={exam.examination_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                        {exam.examination_name}
                      </p>

                      <p className="mt-1 text-xs text-[#697D76]">
                        ID: {exam.examination_id}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm font-bold text-[#163029]">
                      {exam.program_code || exam.program_name || '—'}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#15803D]">
                        {exam.examination_type}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <DurationBadge type={exam.examination_type} />
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-[#52635D]">
                      Semester {exam.semester}
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-[#52635D]">
                      {exam.academic_year}
                    </td>

                    <td className="px-5 py-4 text-sm text-[#52635D]">
                      <div className="font-semibold text-[#0A1714]">
                        {formatDate(exam.start_date)}
                      </div>

                      <div className="mt-1 text-xs text-[#697D76]">
                        to {formatDate(exam.end_date)}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          Number(exam.total_schedules) > 0
                            ? 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'
                            : 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                        }`}
                      >
                        {exam.total_schedules || 0} scheduled
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={exam.schedule_status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          title="View examination"
                          onClick={() => openViewExamination(exam)}
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          type="button"
                          title="Schedule courses"
                          onClick={() => openAddSchedule(exam)}
                          disabled={isPublished(exam)}
                          className="rounded-xl p-2 text-[#15803D] transition hover:scale-105 hover:bg-[#DCFCE7] disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <CalendarDays size={17} />
                        </button>

                        <button
                          type="button"
                          title="Edit examination"
                          onClick={() => openEditExamination(exam)}
                          disabled={isPublished(exam)}
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7] disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Pencil size={17} />
                        </button>

                        {isPublished(exam) ? (
                          <button
                            type="button"
                            title="Unpublish examination"
                            onClick={() => handleUnpublish(exam)}
                            disabled={saving}
                            className="rounded-xl p-2 text-[#3F6212] transition hover:scale-105 hover:bg-[#ECFCCB] disabled:opacity-30"
                          >
                            <Unlock size={17} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            title="Publish examination"
                            onClick={() => handlePublish(exam)}
                            disabled={
                              saving ||
                              Number(exam.total_schedules) === 0
                            }
                            className="rounded-xl p-2 text-[#15803D] transition hover:scale-105 hover:bg-[#DCFCE7] disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Send size={17} />
                          </button>
                        )}

                        <button
                          type="button"
                          title="Delete examination"
                          onClick={() => handleDeleteExamination(exam)}
                          disabled={isPublished(exam)}
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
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

      {/* CREATE EXAMINATION */}

      {modal === 'add-examination' && (
        <Modal
          title="Create Examination"
          onClose={closeModal}
        >
          <ExaminationForm
            options={options}
            onSubmit={handleCreateExamination}
            onCancel={closeModal}
            loading={saving}
          />
        </Modal>
      )}

      {/* EDIT EXAMINATION */}

      {modal === 'edit-examination' && (
        <Modal
          title="Edit Examination"
          onClose={closeModal}
        >
          <ExaminationForm
            initialData={examinationFormData}
            options={options}
            onSubmit={handleUpdateExamination}
            onCancel={closeModal}
            loading={saving}
          />
        </Modal>
      )}

      {/* BULK SCHEDULING */}

      {modal === 'bulk-schedule' && selectedExamination && (
        <Modal
          title="Schedule All Courses"
          onClose={closeModal}
          size="max-w-5xl"
        >
          {coursesLoading ? (
            <div className="flex items-center justify-center gap-3 py-12 text-sm font-medium text-[#5F706A]">
              <RefreshCw size={18} className="animate-spin text-[#16A34A]" />
              Loading courses...
            </div>
          ) : (
            <BulkScheduleForm
              examination={{
                ...selectedExamination,
                program_name: options.programs.find(
                  (program) =>
                    Number(program.program_id) ===
                    Number(selectedExamination.program_id)
                )?.program_name,
              }}
              courses={bulkCourses}
              classrooms={options.classrooms}
              onSubmit={handleCreateBulkSchedules}
              onCancel={closeModal}
              loading={saving}
            />
          )}
        </Modal>
      )}

      {/* ADD INDIVIDUAL SCHEDULE */}

      {modal === 'add-single-schedule' && selectedExamination && (
        <Modal
          title="Add Examination Schedule"
          onClose={closeModal}
        >
          <ScheduleForm
            examination={selectedExamination}
            options={options}
            existingSchedules={selectedExamination.schedules || []}
            onSubmit={handleCreateSchedule}
            onCancel={closeModal}
            loading={saving}
          />
        </Modal>
      )}

      {/* EDIT SCHEDULE */}

      {modal === 'edit-schedule' && selectedSchedule && (
        <Modal
          title="Edit Examination Schedule"
          onClose={closeModal}
        >
          <ScheduleForm
            examination={
              viewData?.examination || selectedExamination
            }
            options={options}
            initialData={scheduleFormData}
            existingSchedules={viewData?.schedules || []}
            onSubmit={handleUpdateSchedule}
            onCancel={closeModal}
            loading={saving}
          />
        </Modal>
      )}

      {/* VIEW EXAMINATION */}

      {modal === 'view-examination' && (
        <Modal
          title="Examination Details"
          onClose={closeModal}
          size="max-w-6xl"
        >
          {!viewData ? (
            <div className="flex items-center justify-center gap-3 py-12 text-sm font-medium text-[#5F706A]">
              <RefreshCw size={18} className="animate-spin text-[#16A34A]" />
              Loading examination details...
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#CBE6D8] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/70 p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-extrabold text-[#0A1714]">
                        {viewData.examination.examination_name}
                      </h3>
                      <StatusBadge status={viewData.examination.schedule_status} />
                      <DurationBadge type={viewData.examination.examination_type} />
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-[#52635D]">
                      {viewData.examination.program_name || viewData.examination.program_code || 'Selected Program'}
                      {' · '}Semester {viewData.examination.semester}
                      {' · '}{viewData.examination.academic_year}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#15803D]">
                      Exam Period: {formatDate(viewData.examination.start_date)} – {formatDate(viewData.examination.end_date)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!isPublished(viewData.examination) && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAutoGenerateSchedules(viewData.examination)}
                          disabled={saving}
                          className="inline-flex items-center gap-2 rounded-2xl border border-[#99F6E4] bg-[#F0FDFA] px-4 py-2 text-xs font-bold text-[#0F766E] transition hover:bg-[#CCFBF1] disabled:opacity-50"
                        >
                          <Sparkles size={15} />
                          Auto-Generate Schedules
                        </button>

                        <button
                          type="button"
                          onClick={() => openAddSchedule(viewData.examination)}
                          disabled={saving}
                          className="inline-flex items-center gap-2 rounded-2xl border border-[#BBF7D0] bg-white px-4 py-2 text-xs font-bold text-[#15803D] transition hover:bg-[#F0FDF4] disabled:opacity-50"
                        >
                          <Plus size={15} />
                          Add Schedule
                        </button>
                      </>
                    )}

                    {isPublished(viewData.examination) ? (
                      <button
                        type="button"
                        onClick={() => handleUnpublish(viewData.examination)}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-2xl border border-[#D9F99D] bg-[#F7FEE7] px-4 py-2 text-xs font-bold text-[#3F6212] transition hover:bg-[#ECFCCB] disabled:opacity-50"
                      >
                        <Unlock size={15} />
                        Unpublish
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePublish(viewData.examination)}
                        disabled={
                          saving ||
                          Number(viewData.schedules?.length || 0) === 0
                        }
                        className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2 text-xs font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:from-[#4ADE80] hover:to-[#22C55E] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Send size={15} />
                        Publish Examination
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#163029]">
                    Scheduled Courses ({viewData.schedules?.length || 0})
                  </h4>
                </div>

                {!viewData.schedules || viewData.schedules.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#CBE6D8] bg-[#F8FBF9] p-10 text-center">
                    <CalendarDays size={32} className="mx-auto text-[#86EFAC]" />
                    <p className="mt-2 text-sm font-bold text-[#0A1714]">
                      No schedules added yet
                    </p>
                    <p className="mt-1 text-xs text-[#5F706A]">
                      Use automatic generation or add schedules manually to assign dates, times and rooms.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
                    <table className="w-full min-w-[820px] text-left">
                      <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                        <tr>
                          <th className="px-4 py-3">Course</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Time</th>
                          <th className="px-4 py-3">Room Allocation</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7EFEA] bg-white text-sm">
                        {viewData.schedules.map((schedule) => {
                          const allocations = getRoomAllocations(schedule)

                          return (
                            <tr
                              key={schedule.exam_schedule_id}
                              className="transition-colors hover:bg-[#F7FCF9]"
                            >
                              <td className="px-4 py-3.5">
                                <span className="inline-block rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-xs font-extrabold text-[#15803D]">
                                  {schedule.course_code}
                                </span>
                                <p className="mt-1 font-bold text-[#0A1714]">
                                  {schedule.course_name}
                                </p>
                              </td>

                              <td className="px-4 py-3.5 font-semibold text-[#0A1714]">
                                {formatDate(schedule.exam_date)}
                              </td>

                              <td className="px-4 py-3.5 font-medium text-[#52635D]">
                                {formatTime(schedule.start_time)} – {formatTime(schedule.end_time)}
                              </td>

                              <td className="px-4 py-3.5">
                                {allocations.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {allocations.map((room, idx) => (
                                      <span
                                        key={room.allocation_id || room.classroom_id || idx}
                                        className="inline-flex items-center gap-1 rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-bold text-[#0F766E]"
                                      >
                                        <Building2 size={12} />
                                        {getRoomLabel(room)}
                                        {room.allocated_students != null && (
                                          <span className="ml-1 inline-flex items-center gap-0.5 text-[11px] text-[#163029]">
                                            <Users size={11} />
                                            {room.allocated_students}
                                          </span>
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-bold text-[#0F766E]">
                                    <Building2 size={12} />
                                    {getRoomLabel(schedule)}
                                  </span>
                                )}
                              </td>

                              <td className="px-4 py-3.5">
                                <div className="flex justify-end gap-1">
                                  <button
                                    type="button"
                                    title="Edit schedule"
                                    onClick={() => openEditSchedule(schedule)}
                                    disabled={isPublished(viewData.examination)}
                                    className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7] disabled:cursor-not-allowed disabled:opacity-30"
                                  >
                                    <Pencil size={16} />
                                  </button>

                                  <button
                                    type="button"
                                    title="Delete schedule"
                                    onClick={() => handleDeleteSchedule(schedule)}
                                    disabled={isPublished(viewData.examination)}
                                    className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}