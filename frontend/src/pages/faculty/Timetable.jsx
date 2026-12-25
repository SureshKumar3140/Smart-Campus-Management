import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  Clock,
  BookOpen,
  MapPin,
  Building2,
  RefreshCw,
  Loader2,
  AlertCircle,
  ClipboardCheck,
  GraduationCap,
  Sparkles,
} from 'lucide-react'
import api from '../../services/api'

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

const getErrorMessage = (error) => {
  const detail = error.response?.data?.detail

  return typeof detail === 'string'
    ? detail
    : detail?.message || error.message || 'Unable to load timetable.'
}

const formatTime = (value) => {
  if (!value) return '-'

  const [hour, minute] = String(value).split(':')
  const h = Number(hour)

  return `${h % 12 || 12}:${minute} ${h >= 12 ? 'PM' : 'AM'}`
}

const FacultyTimetable = () => {
  const navigate = useNavigate()

  const [timetable, setTimetable] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedDay, setSelectedDay] = useState('All')
  const [refreshing, setRefreshing] = useState(false)

  const heroRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const fetchTimetable = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    try {
      const response = await api.get('/faculty/timetable')
      setTimetable(Array.isArray(response.data) ? response.data : [])
    } catch (err) {
      console.error('Faculty timetable error:', err)
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchTimetable()
  }, [])

  const filteredTimetable = useMemo(() => {
    const result = selectedDay === 'All'
      ? timetable
      : timetable.filter((item) => item.day === selectedDay)

    return [...result].sort((a, b) => {
      const dayDifference =
        DAYS.indexOf(a.day) - DAYS.indexOf(b.day)

      if (dayDifference !== 0) return dayDifference

      return String(a.start_time).localeCompare(String(b.start_time))
    })
  }, [timetable, selectedDay])

  const groupedTimetable = useMemo(() => {
    return DAYS.map((day) => ({
      day,
      classes: filteredTimetable.filter((item) => item.day === day),
    })).filter((group) => group.classes.length > 0)
  }, [filteredTimetable])

  const stats = useMemo(() => ({
    total: timetable.length,
    courses: new Set(timetable.map((item) => item.course_id)).size,
    classrooms: new Set(timetable.map((item) => item.classroom_id)).size,
    days: new Set(timetable.map((item) => item.day)).size,
  }), [timetable])

  const handleTakeAttendance = (item) => {
    navigate('/faculty/attendance', {
      state: {
        timetable_id: item.timetable_id,
        course_id: item.course_id,
      },
    })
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

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Weekly Teaching Schedule
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              My Timetable
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              View your assigned classes and scheduled sessions
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchTimetable(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={`text-[#86EFAC] ${refreshing ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Scheduled Classes',
            value: stats.total,
            icon: CalendarDays,
            color: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
            ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
            hoverBorder: 'hover:border-[#4ADE80]',
          },
          {
            label: 'Assigned Courses',
            value: stats.courses,
            icon: BookOpen,
            color: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
            ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
            hoverBorder: 'hover:border-[#A3E635]',
          },
          {
            label: 'Classrooms',
            value: stats.classrooms,
            icon: Building2,
            color: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
            ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
            hoverBorder: 'hover:border-[#2DD4BF]',
          },
          {
            label: 'Teaching Days',
            value: stats.days,
            icon: GraduationCap,
            color: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
            ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
            hoverBorder: 'hover:border-[#FBBF24]',
          },
        ].map((item) => {
          const Icon = item.icon

          return (
            <div
              key={item.label}
              className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${item.hoverBorder}`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${item.ribbon}`}
              />
              <div className="mt-1 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#52635D]">
                    {item.label}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                    {item.value}
                  </p>
                </div>

                <div
                  className={`rounded-2xl p-3.5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${item.color}`}
                >
                  <Icon size={23} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* DAY FILTER */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <CalendarDays size={18} />
          </span>
          <h2 className="text-base font-extrabold text-[#0A1714]">
            Filter by Day
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', ...DAYS].map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition-all duration-200 ${
                selectedDay === day
                  ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)]'
                  : 'border border-[#E2EBE7] bg-[#F8FBF9] text-[#52635D] hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]'
              }`}
            >
              {day}
            </button>
          ))}
        </div>
      </div>

      {/* CLASSES */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-extrabold text-[#0A1714]">
            Scheduled Classes
          </h2>
          <p className="text-sm font-medium text-[#5F706A]">
            {filteredTimetable.length} classes displayed
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center font-bold text-[#163029]">
            <Loader2 size={28} className="mx-auto mb-3 animate-spin text-[#16A34A]" />
            Loading your timetable...
          </div>
        ) : groupedTimetable.length === 0 ? (
          <div className="py-16 text-center">
            <CalendarDays
              size={38}
              className="mx-auto mb-3 text-[#86EFAC]"
            />
            <p className="font-extrabold text-[#0A1714]">
              No scheduled classes found
            </p>
            <p className="mt-1 text-sm text-[#5F706A]">
              Your timetable will appear here once classes are assigned.
            </p>
          </div>
        ) : (
          <div className="space-y-7">
            {groupedTimetable.map((group) => (
              <section key={group.day}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-3.5 py-1.5 text-sm font-extrabold text-[#15803D]">
                    {group.day}
                  </span>
                  <span className="text-xs font-semibold text-[#697D76]">
                    {group.classes.length} classes
                  </span>
                </div>

                <div className="space-y-3">
                  {group.classes.map((item) => (
                    <div
                      key={item.timetable_id}
                      className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9]/50 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#86EFAC] hover:bg-white hover:shadow-[0_12px_26px_-10px_rgba(34,197,94,0.16)]"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-2.5 py-1 text-xs font-extrabold text-[#15803D]">
                              {item.course_code}
                            </span>

                            <span className="text-xs font-semibold text-[#5F706A]">
                              Semester {item.semester}
                            </span>

                            <span className="text-xs font-semibold text-[#5F706A]">
                              {item.academic_year}
                            </span>
                          </div>

                          <h3 className="mt-2 text-base font-extrabold text-[#0A1714]">
                            {item.course_name}
                          </h3>

                          <p className="mt-1 text-sm font-medium text-[#52635D]">
                            {item.program_name || item.program_code || 'Program'}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-[#5F706A]">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock size={15} className="text-[#16A34A]" />
                              {formatTime(item.start_time)}
                              {' - '}
                              {formatTime(item.end_time)}
                            </span>

                            <span className="inline-flex items-center gap-1.5">
                              <MapPin size={15} className="text-[#16A34A]" />
                              Room {item.room_number || item.classroom_id}
                            </span>

                            <span className="inline-flex items-center gap-1.5">
                              <Building2 size={15} className="text-[#16A34A]" />
                              {item.building_name || 'Building'}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleTakeAttendance(item)}
                          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)] transition hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E]"
                        >
                          <ClipboardCheck size={17} />
                          Take Attendance
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default FacultyTimetable