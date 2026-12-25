import { useEffect, useRef, useState } from 'react'

import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Clock,
  Bell,
  ArrowRight,
  GraduationCap,
  MapPin,
  Loader2,
  Sparkles,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

import {
  getStudentById,
  getStudentCourses,
  getStudentTimetable,
  getStudentAttendance,
  getMyExaminations,
} from '../../services/studentservice'

// Convert time strings into minutes for comparison and sorting.
const getTimeInMinutes = (time) => {
  if (!time) return 0

  const value = String(time).trim()
  const match = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i)

  if (!match) return 0

  let hours = Number(match[1])
  const minutes = Number(match[2])
  const period = match[3]?.toUpperCase()

  if (period === 'PM' && hours !== 12) hours += 12
  if (period === 'AM' && hours === 12) hours = 0

  return hours * 60 + minutes
}

// Display time values in a readable format.
const formatTime = (time) => {
  if (!time) return 'Time unavailable'

  const value = String(time).trim()
  const match = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i)

  if (!match) return value

  let hours = Number(match[1])
  const minutes = Number(match[2])

  if (match[3]) {
    return `${hours}:${String(minutes).padStart(2, '0')} ${match[3].toUpperCase()}`
  }

  const date = new Date()
  date.setHours(hours, minutes, 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function Dashboard() {
  const { user } = useAuth()

  const [student, setStudent] = useState(null)
  const [courses, setCourses] = useState(null)
  const [attendance, setAttendance] = useState(null)
  const [timetable, setTimetable] = useState([])
  const [examinations, setExaminations] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const heroRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  // Fetch dashboard information.
  useEffect(() => {
    const loadDashboard = async () => {
      if (!user?.student_id) {
        setLoading(false)
        setError('Your account is not linked to a student profile.')
        return
      }

      setLoading(true)
      setError('')

      const results = await Promise.allSettled([
        getStudentById(user.student_id),
        getStudentCourses(user.student_id),
        getStudentAttendance(user.student_id),
        getStudentTimetable(user.student_id),
        getMyExaminations(),
      ])

      if (results[0].status === 'fulfilled') {
        setStudent(results[0].value)
      }

      if (results[1].status === 'fulfilled') {
        setCourses(results[1].value)
      }

      if (results[2].status === 'fulfilled') {
        setAttendance(results[2].value)
      }

      if (results[3].status === 'fulfilled') {
        setTimetable(results[3].value?.timetable || [])
      }

      if (results[4].status === 'fulfilled') {
        setExaminations(results[4].value)
      }

      const failedRequests = results.filter(
        (result) => result.status === 'rejected'
      )

      if (failedRequests.length > 0) {
        console.error('Some dashboard requests failed:', failedRequests)
        setError('Some academic information could not be loaded.')
      }

      setLoading(false)
    }

    loadDashboard()
  }, [user?.student_id])

  // Actual student first name.
  const firstName =
    student?.first_name ||
    user?.first_name ||
    'Student'

  // Today's weekday and current time.
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
  })

  const currentMinutes =
    new Date().getHours() * 60 + new Date().getMinutes()

  // Filter and sort today's classes.
  const todayClasses = timetable
    .filter(
      (item) =>
        String(item.day_of_week || '').toLowerCase() === today.toLowerCase()
    )
    .sort(
      (a, b) =>
        getTimeInMinutes(a.start_time) - getTimeInMinutes(b.start_time)
    )

  // Identify the next or currently running class.
  const nextClass = todayClasses.find((item) => {
    const end = getTimeInMinutes(item.end_time)
    return currentMinutes <= end
  })

  const isClassOngoing = nextClass
    ? currentMinutes >= getTimeInMinutes(nextClass.start_time) &&
      currentMinutes <= getTimeInMinutes(nextClass.end_time)
    : false

  // Dashboard statistics.
  const courseCount = courses?.total_courses ?? 0

  const attendancePercentage =
    attendance?.summary?.attendance_percentage

  const upcomingExamCount =
    examinations?.summary?.upcoming_examinations ?? 0

  const nextClassValue = nextClass
    ? nextClass.course_code || nextClass.course_name || 'Upcoming'
    : todayClasses.length > 0
      ? 'No more classes'
      : 'No classes'

  const stats = [
    {
      title: 'Enrolled Courses',
      value: loading ? '...' : courseCount,
      subtitle: 'Current semester',
      icon: BookOpen,
      iconStyle: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
    },
    {
      title: 'Attendance',
      value: loading
        ? '...'
        : attendancePercentage != null
          ? `${Number(attendancePercentage).toFixed(1)}%`
          : '—',
      subtitle: 'Overall attendance',
      icon: ClipboardCheck,
      iconStyle: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
    },
    {
      title: 'Upcoming Exams',
      value: loading ? '...' : upcomingExamCount,
      subtitle: 'Scheduled examinations',
      icon: FileText,
      iconStyle: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
    },
    {
      title: 'Next Class',
      value: loading ? '...' : nextClassValue,
      subtitle: nextClass
        ? `${isClassOngoing ? 'In progress' : 'Today'} · ${formatTime(nextClass.start_time)}`
        : "Today's timetable",
      icon: CalendarDays,
      iconStyle: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hoverBorder: 'hover:border-[#FBBF24]',
    },
  ]

  const quickAccess = [
    {
      title: 'My Courses',
      description: 'View enrolled subjects',
      icon: BookOpen,
      color: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      link: '/student/courses',
    },
    {
      title: 'Attendance',
      description: 'Track your attendance',
      icon: ClipboardCheck,
      color: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      link: '/student/attendance',
    },
    {
      title: 'Timetable',
      description: 'Check your class schedule',
      icon: CalendarDays,
      color: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      link: '/student/timetable',
    },
    {
      title: 'Examinations',
      description: 'View exams and results',
      icon: FileText,
      color: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      link: '/student/examinations',
    },
  ]

  return (
    <div className="space-y-7">
      {/* Welcome Section */}
      <div
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
        className="relative overflow-hidden rounded-3xl border border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-6 text-white shadow-[0_18px_42px_-12px_rgba(10,23,20,0.3)] sm:p-8"
      >
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.25), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-12 -top-16 h-60 w-60 rounded-full bg-[#22C55E]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              STUDENT DASHBOARD
            </div>

            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Welcome back, {firstName}!
            </h1>

            <p className="mt-2 text-sm text-[#A7BDB5]">
              Here's an overview of your academic activities.
            </p>
          </div>

          <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#4ADE80]/30 bg-white/10 text-[#86EFAC] backdrop-blur-xs sm:flex">
            <GraduationCap size={44} />
          </div>
        </div>
      </div>

      {/* Loading / Error Message */}
      {loading && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#CBE6D8] bg-[#F0FDF4] px-4 py-3 text-sm font-bold text-[#15803D]">
          <Loader2 size={18} className="animate-spin text-[#16A34A]" />
          Loading your academic information...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-sm font-semibold text-[#92400E]">
          {error} Please refresh the page or check the relevant portal section.
        </div>
      )}

      {/* Academic Statistics */}
      <div>
        <h2 className="mb-4 text-lg font-extrabold text-[#0A1714]">
          Academic Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon

            return (
              <div
                key={stat.title}
                className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${stat.hoverBorder}`}
              >
                <div
                  className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${stat.ribbon}`}
                />

                <div className="mt-1 flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#52635D]">
                    {stat.title}
                  </p>

                  <div
                    className={`rounded-2xl p-3 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${stat.iconStyle}`}
                  >
                    <Icon size={21} />
                  </div>
                </div>

                <h3 className="mt-4 truncate text-3xl font-extrabold tracking-tight text-[#0A1714]">
                  {stat.value}
                </h3>

                <p className="mt-1 text-xs font-medium text-[#697D76]">
                  {stat.subtitle}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Today's Schedule */}
        <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)] xl:col-span-2">
          <div className="flex items-center justify-between border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5">
            <div>
              <h2 className="font-extrabold text-[#0A1714]">
                Today's Schedule
              </h2>

              <p className="mt-0.5 text-xs font-semibold text-[#5F706A]">
                {today} · Your daily classes
              </p>
            </div>

            <div className="rounded-2xl bg-[#DCFCE7] p-2.5 text-[#15803D]">
              <CalendarDays size={20} />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-[#16A34A]">
              <Loader2 size={22} className="animate-spin" />
            </div>
          ) : todayClasses.length > 0 ? (
            <div className="divide-y divide-[#E7EFEA]">
              {todayClasses.map((item) => {
                const ongoing =
                  currentMinutes >= getTimeInMinutes(item.start_time) &&
                  currentMinutes <= getTimeInMinutes(item.end_time)

                return (
                  <div
                    key={item.timetable_id}
                    className="flex flex-col justify-between gap-3 p-5 transition-colors hover:bg-[#F7FCF9] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-3 text-[#15803D]">
                        <BookOpen size={21} />
                      </div>

                      <div>
                        <h3 className="font-bold text-[#0A1714]">
                          {item.course_name || 'Course'}
                        </h3>

                        <p className="mt-1 text-sm font-medium text-[#52635D]">
                          {item.course_code || ''}
                          {item.faculty_first_name
                            ? ` · ${item.faculty_first_name} ${item.faculty_last_name || ''}`
                            : ''}
                        </p>

                        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#697D76]">
                          <MapPin size={13} className="text-[#16A34A]" />
                          {[item.room_number, item.building_name]
                            .filter(Boolean)
                            .join(', ') || 'Room not specified'}
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-sm font-bold text-[#0A1714]">
                        {formatTime(item.start_time)} –{' '}
                        {formatTime(item.end_time)}
                      </p>

                      {ongoing && (
                        <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-bold text-[#15803D]">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#22C55E]" />
                          In progress
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="rounded-2xl bg-[#F0FDF4] p-4 text-[#16A34A]">
                <Clock size={30} />
              </div>

              <p className="mt-4 font-bold text-[#0A1714]">
                No classes scheduled today
              </p>

              <p className="mt-1 text-sm text-[#5F706A]">
                Your upcoming classes will appear here.
              </p>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <div className="flex items-center justify-between border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5">
            <div>
              <h2 className="font-extrabold text-[#0A1714]">
                Notifications
              </h2>

              <p className="mt-0.5 text-xs font-semibold text-[#5F706A]">
                Latest campus updates
              </p>
            </div>

            <div className="rounded-2xl bg-[#FEF3C7] p-2.5 text-[#B45309]">
              <Bell size={20} />
            </div>
          </div>

          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="rounded-2xl bg-[#FFFBEB] p-4 text-[#D97706]">
              <Bell size={28} />
            </div>

            <p className="mt-4 font-bold text-[#0A1714]">
              No new notifications
            </p>

            <p className="mt-1 text-sm text-[#5F706A]">
              Important announcements will appear here.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Access */}
      <div>
        <h2 className="mb-4 text-lg font-extrabold text-[#0A1714]">
          Quick Access
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickAccess.map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.title}
                to={item.link}
                className="group flex items-center justify-between rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#4ADE80] hover:shadow-[0_14px_28px_-10px_rgba(34,197,94,0.16)]"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`rounded-2xl p-3 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${item.color}`}
                  >
                    <Icon size={22} />
                  </div>

                  <div>
                    <h3 className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                      {item.title}
                    </h3>

                    <p className="mt-0.5 text-xs font-medium text-[#5F706A]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <ArrowRight
                  size={18}
                  className="text-[#697D76] transition group-hover:translate-x-1 group-hover:text-[#16A34A]"
                />
              </Link>
            )
          })}
        </div>
      </div>

      {/* Campus Information */}
      <div className="flex items-center gap-3.5 rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="rounded-2xl bg-[#DCFCE7] p-3 text-[#15803D]">
          <MapPin size={22} />
        </div>

        <div>
          <h3 className="font-bold text-[#0A1714]">
            Smart Campus
          </h3>

          <p className="mt-0.5 text-sm text-[#5F706A]">
            Your university information and academic resources in one place.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Dashboard