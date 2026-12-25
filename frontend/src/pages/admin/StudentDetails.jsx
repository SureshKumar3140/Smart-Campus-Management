import { useEffect, useState, useRef } from 'react'
import {
  X,
  UserRound,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Loader2,
  AlertCircle,
  Sparkles,
} from 'lucide-react'

import {
  getStudentById,
  getStudentCourses,
  getStudentTimetable,
  getStudentAttendance,
} from '../../services/studentservice'

const tabs = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'timetable', label: 'Timetable', icon: CalendarDays },
  { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
]

function StudentDetails({ studentId, onClose }) {
  const [activeTab, setActiveTab] = useState('profile')
  const [student, setStudent] = useState(null)
  const [courses, setCourses] = useState([])
  const [timetable, setTimetable] = useState([])
  const [attendance, setAttendance] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  useEffect(() => {
    const loadDetails = async () => {
      try {
        setLoading(true)
        setError('')

        const [
          studentData,
          courseData,
          timetableData,
          attendanceData,
        ] = await Promise.all([
          getStudentById(studentId),
          getStudentCourses(studentId),
          getStudentTimetable(studentId),
          getStudentAttendance(studentId),
        ])

        setStudent(studentData)
        setCourses(courseData.courses || [])
        setTimetable(timetableData.timetable || [])
        setAttendance(attendanceData)
      } catch (err) {
        const detail = err.response?.data?.detail

        setError(
          typeof detail === 'string'
            ? detail
            : 'Unable to load student details.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadDetails()
  }, [studentId])

  const formatDate = (value) => {
    if (!value) return '—'

    return new Date(value).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  const formatTime = (value) => {
    if (!value) return '—'

    return new Date(`2000-01-01T${value}`).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  const statusStyle = (status) => {
    const styles = {
      Present: 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]',
      Absent: 'border border-red-200 bg-red-50 text-red-700',
      Late: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
      Excused: 'border border-[#CBE6D8] bg-[#F2F6F4] text-[#52635D]',
    }

    return styles[status] || 'border border-[#CBE6D8] bg-[#F2F6F4] text-[#52635D]'
  }

  const renderProfile = () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {[
        ['First Name', student.first_name],
        ['Last Name', student.last_name],
        ['Registration Number', student.registration_number],
        ['Email', student.email],
        ['Phone', student.phone],
        ['Gender', student.gender],
        ['Admission Date', formatDate(student.admission_date)],
        ['Current Semester', `Semester ${student.current_semester}`],
        ['Program ID', student.program_id],
        ['Student ID', student.student_id],
      ].map(([label, value]) => (
        <div
          key={label}
          className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4 transition-colors hover:border-[#BBF7D0] hover:bg-[#F0FDF4]/50"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
            {label}
          </p>
          <p className="mt-1 break-words text-sm font-bold text-[#0A1714]">
            {value || '—'}
          </p>
        </div>
      ))}
    </div>
  )

  const renderCourses = () => (
    <div className="space-y-3">
      {courses.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#CBE6D8] bg-[#F8FBF9] py-10 text-center text-sm font-medium text-[#5F706A]">
          No course records found.
        </p>
      ) : (
        courses.map((course) => (
          <div
            key={course.course_id}
            className="rounded-2xl border border-[#E2EBE7] bg-white p-4 shadow-2xs transition-all hover:border-[#86EFAC] hover:bg-[#F7FCF9]"
          >
            <div className="flex flex-col justify-between gap-2 sm:flex-row">
              <div>
                <p className="font-bold text-[#0A1714]">
                  {course.course_name}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#5F706A]">
                  {course.course_code} · Semester {course.semester}
                </p>
              </div>

              <span className="h-fit rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-xs font-bold text-[#0F766E]">
                {course.enrollment_status || 'Unknown'}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E7EFEA] pt-3 text-xs font-semibold text-[#52635D]">
              <p>
                Credits:{' '}
                <span className="font-bold text-[#0A1714]">{course.credits}</span>
              </p>
              <p>
                Faculty:{' '}
                <span className="font-bold text-[#0A1714]">
                  {course.faculty_first_name || 'Not assigned'}{' '}
                  {course.faculty_last_name || ''}
                </span>
              </p>
            </div>
          </div>
        ))
      )}
    </div>
  )

  const renderTimetable = () => (
    <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
      {timetable.length === 0 ? (
        <p className="bg-[#F8FBF9] py-10 text-center text-sm font-medium text-[#5F706A]">
          No timetable entries found for this academic year.
        </p>
      ) : (
        <table className="w-full min-w-[650px] text-left">
          <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
            <tr>
              <th className="px-4 py-3.5">Day</th>
              <th className="px-4 py-3.5">Time</th>
              <th className="px-4 py-3.5">Course</th>
              <th className="px-4 py-3.5">Faculty</th>
              <th className="px-4 py-3.5">Classroom</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7EFEA] bg-white">
            {timetable.map((item) => (
              <tr
                key={item.timetable_id}
                className="text-sm transition-colors hover:bg-[#F7FCF9]"
              >
                <td className="px-4 py-3.5 font-bold text-[#0A1714]">
                  {item.day_of_week}
                </td>
                <td className="px-4 py-3.5 text-xs font-semibold text-[#52635D]">
                  {formatTime(item.start_time)} – {formatTime(item.end_time)}
                </td>
                <td className="px-4 py-3.5">
                  <span className="inline-block rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-xs font-extrabold text-[#15803D]">
                    {item.course_code}
                  </span>
                  <p className="mt-1 text-xs font-medium text-[#52635D]">
                    {item.course_name}
                  </p>
                </td>
                <td className="px-4 py-3.5 text-sm font-medium text-[#52635D]">
                  {item.faculty_first_name || '—'} {item.faculty_last_name || ''}
                </td>
                <td className="px-4 py-3.5 text-sm font-semibold text-[#0A1714]">
                  {item.room_number || '—'}
                  <p className="text-xs font-normal text-[#697D76]">
                    {item.building_name || ''}
                  </p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )

  const renderAttendance = () => {
    if (!attendance) return null

    const summary = attendance.summary || {}

    const attendanceSummaryCards = [
      {
        label: 'Attendance',
        value: `${summary.attendance_percentage ?? 0}%`,
        ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
        badge: 'Overall',
        badgeClass: 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
      },
      {
        label: 'Present',
        value: summary.present ?? 0,
        ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
        badge: 'Attended',
        badgeClass: 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
      },
      {
        label: 'Absent',
        value: summary.absent ?? 0,
        ribbon: 'from-red-500 via-rose-400 to-red-600',
        badge: 'Missed',
        badgeClass: 'border border-red-200 bg-red-50 text-red-700',
      },
      {
        label: 'Late',
        value: summary.late ?? 0,
        ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
        badge: 'Delayed',
        badgeClass: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
      },
    ]

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {attendanceSummaryCards.map((card) => (
            <div
              key={card.label}
              className="relative overflow-hidden rounded-2xl border border-[#E2EBE7] bg-white p-4 shadow-2xs"
            >
              <div
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${card.ribbon}`}
              />
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${card.badgeClass}`}
              >
                {card.badge}
              </span>
              <p className="mt-2 text-xs font-semibold text-[#52635D]">
                {card.label}
              </p>
              <p className="mt-1 text-xl font-extrabold text-[#0A1714]">
                {card.value}
              </p>
            </div>
          ))}
        </div>

        <div>
          <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#163029]">
            Subject-wise Attendance
          </h3>

          <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
            <table className="w-full min-w-[500px] text-left">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Attended</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EFEA] bg-white">
                {(attendance.subjects || []).map((subject) => (
                  <tr
                    key={subject.course_id}
                    className="text-sm transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#0A1714]">{subject.course_code}</p>
                      <p className="text-xs text-[#697D76]">{subject.course_name}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A1714]">
                      {subject.attended}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#52635D]">
                      {subject.total_classes}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-[#15803D]">
                      {subject.attendance_percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#163029]">
            Attendance History
          </h3>

          <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
            <table className="w-full min-w-[500px] text-left">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EFEA] bg-white">
                {(attendance.history || []).map((record) => (
                  <tr
                    key={record.attendance_id}
                    className="text-sm transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-4 py-3 font-semibold text-[#0A1714]">
                      {formatDate(record.attendance_date)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#52635D]">
                      {record.course_code} – {record.course_name}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle(
                          record.status
                        )}`}
                      >
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-3 backdrop-blur-xs sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
        <div
          ref={headerRef}
          onMouseMove={handleHeaderMouseMove}
          onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
          className="relative overflow-hidden border-b border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] px-5 py-4 text-white sm:px-6"
        >
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(400px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div>
              <div className="mb-1 inline-flex items-center gap-1 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
                <Sparkles size={11} className="animate-pulse" />
                Student Record
              </div>

              <h2 className="text-lg font-extrabold tracking-tight text-white">
                Student Details
              </h2>
              <p className="mt-0.5 text-sm text-[#A7BDB5]">
                {student
                  ? `${student.first_name} ${student.last_name || ''} · ${student.registration_number}`
                  : 'Student information'}
              </p>
            </div>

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

        <div className="flex gap-1.5 overflow-x-auto border-b border-[#E7EFEA] bg-[#F8FBF9] px-4 pt-3">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 rounded-t-2xl px-4 py-3 text-sm font-bold transition ${
                  active
                    ? 'border border-b-0 border-[#CBE6D8] bg-white text-[#15803D] shadow-2xs'
                    : 'text-[#52635D] hover:bg-white/60 hover:text-[#0A1714]'
                }`}
              >
                <Icon size={16} className={active ? 'text-[#16A34A]' : ''} />
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 size={30} className="animate-spin text-[#16A34A]" />
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
            >
              <AlertCircle size={18} className="shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          ) : student ? (
            <>
              {activeTab === 'profile' && renderProfile()}
              {activeTab === 'courses' && renderCourses()}
              {activeTab === 'timetable' && renderTimetable()}
              {activeTab === 'attendance' && renderAttendance()}
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default StudentDetails