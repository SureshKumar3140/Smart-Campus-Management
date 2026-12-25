import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  ClipboardCheck,
  CalendarDays,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Save,
  AlertCircle,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react'
import api from '../../services/api'

const STATUSES = ['Present', 'Absent', 'Late', 'Excused']

const STATUS_STYLES = {
  Present: 'bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]',
  Absent: 'bg-red-100 text-red-700 border border-red-200',
  Late: 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
  Excused: 'bg-[#CCFBF1] text-[#0F766E] border border-[#99F6E4]',
}

const controlClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

const getToday = () => {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

const formatTime = (time) => {
  if (!time) return ''

  const [hours, minutes] = String(time).split(':')
  const hour = Number(hours)
  const period = hour >= 12 ? 'PM' : 'AM'
  const formattedHour = hour % 12 || 12

  return `${formattedHour}:${minutes} ${period}`
}

const getErrorMessage = (error) => {
  const detail = error.response?.data?.detail

  return typeof detail === 'string'
    ? detail
    : detail?.message || error.message || 'Something went wrong.'
}

const getWeekday = (dateString) => {
  if (!dateString) return ''

  const [year, month, day] = dateString.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  return [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ][date.getDay()]
}

const FacultyAttendance = () => {
  const location = useLocation()

  const [timetable, setTimetable] = useState([])
  const [selectedTimetableId, setSelectedTimetableId] = useState(
    location.state?.timetable_id
      ? String(location.state.timetable_id)
      : ''
  )

  const [attendanceDate, setAttendanceDate] = useState(getToday())
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState({})

  const [loadingTimetable, setLoadingTimetable] = useState(true)
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const heroRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const selectedClass = timetable.find(
    (item) => String(item.timetable_id) === selectedTimetableId
  )

  const dateMatchesDay = selectedClass
    ? getWeekday(attendanceDate) === selectedClass.day
    : false

  // --------------------------------------------------
  // LOAD FACULTY TIMETABLE
  // --------------------------------------------------

  const fetchTimetable = async () => {
    setLoadingTimetable(true)
    setError('')

    try {
      const response = await api.get('/faculty/timetable')
      const data = Array.isArray(response.data) ? response.data : []

      setTimetable(data)

      if (
        location.state?.timetable_id &&
        data.some(
          (item) =>
            String(item.timetable_id) ===
            String(location.state.timetable_id)
        )
      ) {
        setSelectedTimetableId(String(location.state.timetable_id))
      } else if (data.length > 0) {
        setSelectedTimetableId((previous) => {
          if (data.some((item) => String(item.timetable_id) === previous)) {
            return previous
          }

          return String(data[0].timetable_id)
        })
      } else {
        setSelectedTimetableId('')
      }
    } catch (err) {
      console.error('Timetable loading error:', err)
      setError(getErrorMessage(err))
    } finally {
      setLoadingTimetable(false)
    }
  }

  useEffect(() => {
    fetchTimetable()
  }, [])

  // --------------------------------------------------
  // LOAD STUDENTS AND EXISTING ATTENDANCE
  // --------------------------------------------------

  const fetchAttendanceData = async () => {
    if (!selectedClass || !attendanceDate || !dateMatchesDay) {
      setStudents([])
      setAttendance({})
      return
    }

    setLoadingStudents(true)
    setError('')

    try {
      const [studentResponse, attendanceResponse] = await Promise.all([
        api.get('/faculty/students', {
          params: {
            timetable_id: selectedClass.timetable_id,
          },
        }),

        api.get('/faculty/attendance', {
          params: {
            timetable_id: selectedClass.timetable_id,
            attendance_date: attendanceDate,
          },
        }),
      ])

      const studentData = Array.isArray(studentResponse.data)
        ? studentResponse.data
        : studentResponse.data?.students || []

      const attendanceData = Array.isArray(attendanceResponse.data)
        ? attendanceResponse.data
        : attendanceResponse.data?.attendance || []

      setStudents(studentData)

      const existingRecords = {}

      attendanceData.forEach((record) => {
        existingRecords[record.student_id] = record.status
      })

      const initialAttendance = {}

      studentData.forEach((student) => {
        initialAttendance[student.student_id] =
          existingRecords[student.student_id] || 'Present'
      })

      setAttendance(initialAttendance)
    } catch (err) {
      console.error('Attendance data loading error:', err)
      setStudents([])
      setAttendance({})
      setError(getErrorMessage(err))
    } finally {
      setLoadingStudents(false)
    }
  }

  useEffect(() => {
    fetchAttendanceData()
  }, [
    selectedTimetableId,
    attendanceDate,
    timetable,
  ])

  // --------------------------------------------------
  // FILTER STUDENTS
  // --------------------------------------------------

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return students

    return students.filter((student) =>
      [
        student.registration_number,
        student.roll_number,
        student.first_name,
        student.last_name,
        student.email,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(term)
        )
    )
  }, [students, search])

  // --------------------------------------------------
  // ATTENDANCE COUNTS
  // --------------------------------------------------

  const counts = useMemo(() => {
    const result = {
      Present: 0,
      Absent: 0,
      Late: 0,
      Excused: 0,
    }

    Object.values(attendance).forEach((status) => {
      if (result[status] !== undefined) {
        result[status] += 1
      }
    })

    return result
  }, [attendance])

  // --------------------------------------------------
  // UPDATE STATUS
  // --------------------------------------------------

  const updateStatus = (studentId, status) => {
    setAttendance((previous) => ({
      ...previous,
      [studentId]: status,
    }))
  }

  const markAll = (status) => {
    const updated = {}

    students.forEach((student) => {
      updated[student.student_id] = status
    })

    setAttendance(updated)
  }

  // --------------------------------------------------
  // SAVE ATTENDANCE
  // --------------------------------------------------

  const handleSubmit = async () => {
    setError('')
    setSuccess('')

    if (!selectedClass) {
      setError('Please select a timetable session.')
      return
    }

    if (!attendanceDate) {
      setError('Please select an attendance date.')
      return
    }

    if (!dateMatchesDay) {
      setError(
        `The selected date must be a ${selectedClass.day}.`
      )
      return
    }

    if (students.length === 0) {
      setError('There are no enrolled students in this batch for this course.')
      return
    }

    if (Object.keys(attendance).length !== students.length) {
      setError('Please mark attendance for every student.')
      return
    }

    const records = students.map((student) => ({
      student_id: student.student_id,
      status: attendance[student.student_id],
    }))

    if (records.some((record) => !STATUSES.includes(record.status))) {
      setError('Please select a valid status for every student.')
      return
    }

    setSaving(true)

    try {
      await api.post('/faculty/attendance', {
        timetable_id: selectedClass.timetable_id,
        course_id: selectedClass.course_id,
        attendance_date: attendanceDate,
        records,
      })

      setSuccess('Attendance saved successfully.')
      await fetchAttendanceData()
    } catch (err) {
      console.error('Attendance save error:', err)
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  if (loadingTimetable) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-3xl border border-[#CBE6D8] bg-white font-bold text-[#163029] shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <Loader2 size={25} className="mr-3 animate-spin text-[#16A34A]" />
        Loading timetable...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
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

        <div className="relative z-10">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
            <Sparkles size={12} className="animate-pulse" />
            Faculty Roll Call
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
            Attendance Management
          </h1>

          <p className="mt-1 text-sm text-[#A7BDB5]">
            Mark and manage attendance for your assigned classes
          </p>
        </div>
      </div>

      {/* ALERTS */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 text-sm font-bold text-[#15803D]"
        >
          <CheckCircle2 size={18} className="shrink-0 text-[#16A34A]" />
          {success}
        </div>
      )}

      {/* SESSION SELECTION */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <CalendarDays size={18} />
          </span>
          <h2 className="text-base font-extrabold text-[#0A1714]">
            Select Class Session
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#52635D]">
              Timetable Session
            </label>

            <select
              value={selectedTimetableId}
              onChange={(e) => setSelectedTimetableId(e.target.value)}
              className={`${controlClass} py-3`}
            >
              <option value="">Select a class</option>

              {timetable.map((item) => (
                <option
                  key={item.timetable_id}
                  value={item.timetable_id}
                >
                  {item.course_code} - {item.course_name} | {item.batch_name || item.program_name || ''} | {item.day} | {formatTime(item.start_time)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#52635D]">
              Attendance Date
            </label>

            <input
              type="date"
              value={attendanceDate}
              onChange={(e) => setAttendanceDate(e.target.value)}
              className={`${controlClass} py-3`}
            />
          </div>
        </div>

        {selectedClass && (
          <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                Course
              </p>
              <p className="mt-1 text-sm font-extrabold text-[#0A1714]">
                {selectedClass.course_code}
              </p>
              <p className="text-xs font-medium text-[#52635D]">
                {selectedClass.course_name}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                Batch / Section
              </p>
              <p className="mt-1 text-sm font-extrabold text-[#0A1714]">
                {selectedClass.batch_name || 'Not available'}
              </p>
              <p className="text-xs font-medium text-[#52635D]">
                {selectedClass.section ? `Section ${selectedClass.section}` : ''}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                Scheduled Day
              </p>
              <p className="mt-1 text-sm font-extrabold text-[#0A1714]">
                {selectedClass.day}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                Time
              </p>
              <p className="mt-1 text-sm font-extrabold text-[#0A1714]">
                {formatTime(selectedClass.start_time)} - {formatTime(selectedClass.end_time)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                Classroom
              </p>
              <p className="mt-1 text-sm font-extrabold text-[#0A1714]">
                {selectedClass.room_number || selectedClass.classroom_id}
              </p>
              <p className="text-xs font-medium text-[#52635D]">
                {selectedClass.building_name || ''}
              </p>
            </div>
          </div>
        )}

        {selectedClass && attendanceDate && !dateMatchesDay && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-sm font-semibold text-[#92400E]">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-[#D97706]" />
            Select a {selectedClass.day} to take attendance for this session.
            The chosen date is a {getWeekday(attendanceDate)}.
          </div>
        )}
      </div>

      {/* ATTENDANCE SECTION */}
      {selectedClass && dateMatchesDay && (
        <>
          {/* COUNTS */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              {
                label: 'Present',
                value: counts.Present,
                icon: CheckCircle2,
                color: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
                ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
                hoverBorder: 'hover:border-[#4ADE80]',
              },
              {
                label: 'Absent',
                value: counts.Absent,
                icon: XCircle,
                color: 'bg-red-100 text-red-600',
                ribbon: 'from-red-500 via-rose-400 to-red-600',
                hoverBorder: 'hover:border-red-300',
              },
              {
                label: 'Late',
                value: counts.Late,
                icon: Clock,
                color: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
                ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
                hoverBorder: 'hover:border-[#FBBF24]',
              },
              {
                label: 'Excused',
                value: counts.Excused,
                icon: ClipboardCheck,
                color: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
                ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
                hoverBorder: 'hover:border-[#2DD4BF]',
              },
            ].map((item) => {
              const Icon = item.icon

              return (
                <div
                  key={item.label}
                  className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.16)] ${item.hoverBorder}`}
                >
                  <div
                    className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${item.ribbon}`}
                  />
                  <div className="mt-1 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#52635D]">
                        {item.label}
                      </p>
                      <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A1714]">
                        {item.value}
                      </p>
                    </div>

                    <div
                      className={`rounded-2xl p-2.5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${item.color}`}
                    >
                      <Icon size={21} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* STUDENT LIST */}
          <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
            <div className="flex flex-col gap-4 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-[#0A1714]">
                  Student Attendance
                </h2>
                <p className="text-sm font-medium text-[#5F706A]">
                  {students.length} enrolled students
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="group relative">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search students..."
                    className={`${controlClass} pl-9 sm:w-56`}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => markAll('Present')}
                  disabled={loadingStudents || students.length === 0}
                  className="rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] px-3.5 py-2.5 text-sm font-bold text-[#15803D] transition hover:bg-[#DCFCE7] disabled:opacity-50"
                >
                  Mark All Present
                </button>
              </div>
            </div>

            {loadingStudents ? (
              <div className="py-16 text-center font-bold text-[#163029]">
                <Loader2 size={26} className="mx-auto mb-3 animate-spin text-[#16A34A]" />
                Loading students...
              </div>
            ) : students.length === 0 ? (
              <div className="py-16 text-center">
                <Users size={35} className="mx-auto mb-3 text-[#86EFAC]" />
                <p className="font-extrabold text-[#0A1714]">
                  No students found
                </p>
                <p className="mt-1 text-sm text-[#5F706A]">
                  Students assigned to this batch and enrolled in this course will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                      <th className="px-5 py-4">Student</th>
                      <th className="px-5 py-4">Registration No.</th>
                      <th className="px-5 py-4">Email</th>
                      <th className="px-5 py-4">Attendance Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E7EFEA] bg-white">
                    {filteredStudents.map((student) => (
                      <tr
                        key={student.student_id}
                        className="transition-colors hover:bg-[#F7FCF9]"
                      >
                        <td className="px-5 py-4">
                          <p className="font-bold text-[#0A1714]">
                            {student.first_name} {student.last_name}
                          </p>
                        </td>

                        <td className="px-5 py-4 font-semibold text-[#52635D]">
                          {student.registration_number || student.roll_number || '-'}
                        </td>

                        <td className="px-5 py-4 font-medium text-[#5F706A]">
                          {student.email || '-'}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            {STATUSES.map((status) => (
                              <button
                                key={status}
                                type="button"
                                onClick={() => updateStatus(student.student_id, status)}
                                className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                                  attendance[student.student_id] === status
                                    ? STATUS_STYLES[status] + ' ring-2 ring-[#22C55E]/40 ring-offset-1'
                                    : 'border border-[#E2EBE7] bg-[#F8FBF9] text-[#52635D] hover:border-[#86EFAC] hover:bg-[#F0FDF4]'
                                }`}
                              >
                                {status}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* FOOTER */}
            <div className="flex flex-col gap-3 border-t border-[#E7EFEA] bg-[#F8FBF9] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold text-[#5F706A]">
                Attendance for {attendanceDate}
              </p>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving || loadingStudents || students.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {saving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}

                {saving ? 'Saving Attendance...' : 'Save Attendance'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default FacultyAttendance