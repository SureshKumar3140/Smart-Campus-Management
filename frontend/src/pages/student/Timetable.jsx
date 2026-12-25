import { useEffect, useMemo, useRef, useState } from 'react'

import {
  CalendarDays,
  Clock,
  MapPin,
  UserRound,
  BookOpen,
  GraduationCap,
  RefreshCw,
  CalendarCheck,
  Building2,
  Users,
  Sparkles,
} from 'lucide-react'

import { getStudentTimetable } from '../../services/studentservice'
import { useAuth } from '../../context/AuthContext'

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

function formatTime(time) {
  if (!time) return '--:--'

  const [hours, minutes] = time.split(':')
  const date = new Date()

  date.setHours(Number(hours), Number(minutes), 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function Timetable() {
  const { user } = useAuth()
  const studentId = user?.student_id

  const [timetable, setTimetable] = useState([])
  const [batchInfo, setBatchInfo] = useState(null)
  const [selectedDay, setSelectedDay] = useState('Monday')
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

  const fetchTimetable = async () => {
    if (!studentId) {
      setError('Your account is not linked to a student record.')
      setTimetable([])
      setBatchInfo(null)
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')

      const data = await getStudentTimetable(studentId)
      const entries = data.timetable || []

      setTimetable(entries)

      setBatchInfo(
        entries.length
          ? {
              batch_name: entries[0].batch_name,
              section: entries[0].section,
            }
          : null
      )
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load your timetable. Please try again.'
      )
      setTimetable([])
      setBatchInfo(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTimetable()
  }, [studentId])

  const dayClasses = useMemo(() => {
    return timetable.filter(
      (item) => item.day_of_week === selectedDay
    )
  }, [timetable, selectedDay])

  const totalClasses = timetable.length

  const totalDays = new Set(
    timetable.map((item) => item.day_of_week)
  ).size

  const totalHours = timetable.reduce((total, item) => {
    if (!item.start_time || !item.end_time) return total

    const [sh, sm] = item.start_time.split(':').map(Number)
    const [eh, em] = item.end_time.split(':').map(Number)

    return total + ((eh * 60 + em) - (sh * 60 + sm)) / 60
  }, 0)

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="rounded-3xl border border-[#CBE6D8] bg-white px-8 py-7 text-center shadow-[0_12px_32px_-10px_rgba(10,23,20,0.08)]">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#DCFCE7] border-t-[#16A34A]" />

          <p className="text-sm font-bold text-[#163029]">
            Loading your timetable...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-7">
      {/* Page Heading */}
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

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Academic Schedule
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              My Timetable
            </h1>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              View your weekly class schedule and classroom details.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchTimetable}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15"
          >
            <RefreshCw size={16} className="text-[#86EFAC]" />
            Refresh
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          {error}

          <button
            type="button"
            onClick={fetchTimetable}
            className="ml-3 font-extrabold underline hover:text-red-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* Batch Information */}
      {batchInfo && (
        <div className="rounded-3xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 shadow-[0_4px_18px_rgba(10,23,20,0.03)]">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl border border-[#86EFAC] bg-white p-3 text-[#15803D] shadow-2xs">
              <Users size={22} />
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
                Your Assigned Class
              </p>

              <h2 className="mt-1 text-lg font-extrabold text-[#0A1714]">
                {batchInfo.batch_name || 'Assigned Batch'}
              </h2>

              <p className="mt-0.5 text-sm font-semibold text-[#52635D]">
                Section: {batchInfo.section || '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#2DD4BF] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">Total Classes</p>

              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {totalClasses}
              </h2>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] p-3.5 text-[#0F766E] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <BookOpen size={23} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A3E635] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#84CC16] via-[#A3E635] to-[#65A30D]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">Scheduled Days</p>

              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {totalDays}
              </h2>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] p-3.5 text-[#3F6212] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <CalendarCheck size={23} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#4ADE80] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#16A34A]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">Weekly Class Hours</p>

              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {totalHours.toFixed(1)}
              </h2>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-3.5 text-[#15803D] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <Clock size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* No Timetable */}
      {!error && timetable.length === 0 && (
        <div className="rounded-3xl border border-dashed border-[#CBE6D8] bg-white px-5 py-12 text-center shadow-[0_4px_18px_rgba(10,23,20,0.03)]">
          <CalendarDays
            size={32}
            className="mx-auto mb-4 text-[#86EFAC]"
          />

          <h3 className="font-extrabold text-[#0A1714]">
            Timetable Not Published Yet
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm text-[#5F706A]">
            Your batch timetable will appear here once the administration
            publishes the weekly academic schedule.
          </p>
        </div>
      )}

      {/* Weekly Schedule */}
      {timetable.length > 0 && (
        <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5">
            <h2 className="text-lg font-extrabold text-[#0A1714]">
              Weekly Schedule
            </h2>

            <p className="mt-1 text-sm text-[#5F706A]">
              Select a day to view your scheduled classes.
            </p>
          </div>

          {/* Day Selection */}
          <div className="grid grid-cols-3 gap-2.5 p-4 sm:grid-cols-6">
            {DAYS.map((day) => {
              const count = timetable.filter(
                (item) => item.day_of_week === day
              ).length

              const active = selectedDay === day

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`rounded-2xl border px-2 py-3 text-center transition-all duration-200 ${
                    active
                      ? 'border-[#16A34A] bg-gradient-to-b from-[#22C55E] to-[#16A34A] text-white shadow-[0_8px_18px_rgba(22,163,74,0.28)]'
                      : 'border-[#E2EBE7] bg-[#F8FBF9] text-[#52635D] hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]'
                  }`}
                >
                  <p className="text-sm font-extrabold">
                    {day.slice(0, 3)}
                  </p>

                  <p
                    className={`mt-1 text-xs font-semibold ${
                      active ? 'text-[#DCFCE7]' : 'text-[#697D76]'
                    }`}
                  >
                    {count} {count === 1 ? 'Class' : 'Classes'}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Selected Day */}
          <div className="border-t border-[#E7EFEA] p-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#0A1714]">
                  {selectedDay}
                </h3>

                <p className="text-sm font-medium text-[#5F706A]">
                  {dayClasses.length} scheduled classes
                </p>
              </div>
            </div>

            {dayClasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CBE6D8] bg-[#F8FBF9] px-5 py-12 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#16A34A] shadow-2xs">
                  <CalendarDays size={27} />
                </div>

                <h3 className="font-extrabold text-[#0A1714]">
                  No Classes Scheduled
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm text-[#5F706A]">
                  There are no classes scheduled for {selectedDay}.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {dayClasses.map((item) => (
                  <div
                    key={item.timetable_id}
                    className="group rounded-2xl border border-[#E2EBE7] bg-white p-5 transition-all duration-200 hover:border-[#4ADE80] hover:bg-[#F7FCF9]/60 hover:shadow-[0_10px_24px_-10px_rgba(34,197,94,0.16)]"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row">
                      {/* Time */}
                      <div className="min-w-[132px] rounded-2xl border border-[#BBF7D0] bg-gradient-to-b from-[#F0FDF4] to-[#DCFCE7]/60 p-4 text-center">
                        <Clock
                          size={19}
                          className="mx-auto mb-2 text-[#16A34A]"
                        />

                        <p className="text-sm font-extrabold text-[#15803D]">
                          {formatTime(item.start_time)}
                        </p>

                        <p className="my-1 text-xs font-semibold text-[#52635D]">
                          to
                        </p>

                        <p className="text-sm font-extrabold text-[#15803D]">
                          {formatTime(item.end_time)}
                        </p>
                      </div>

                      {/* Class Details */}
                      <div className="min-w-0 flex-1">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-xs font-extrabold text-[#15803D]">
                            {item.course_code}
                          </span>

                          <span className="rounded-xl border border-[#E2EBE7] bg-[#F8FBF9] px-2.5 py-1 text-xs font-bold text-[#52635D]">
                            Semester {item.semester}
                          </span>

                          {item.section && (
                            <span className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-1 text-xs font-bold text-[#0F766E]">
                              Section {item.section}
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg font-extrabold text-[#0A1714]">
                          {item.course_name}
                        </h3>

                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {/* Faculty */}
                          <div className="flex items-start gap-2.5 text-sm text-[#52635D]">
                            <UserRound
                              size={17}
                              className="mt-0.5 shrink-0 text-[#16A34A]"
                            />

                            <div>
                              <p className="text-xs font-semibold text-[#697D76]">
                                Faculty
                              </p>

                              <p className="font-bold text-[#0A1714]">
                                {item.faculty_first_name
                                  ? `${item.faculty_first_name} ${item.faculty_last_name || ''}`
                                  : 'Not assigned'}
                              </p>
                            </div>
                          </div>

                          {/* Classroom */}
                          <div className="flex items-start gap-2.5 text-sm text-[#52635D]">
                            <MapPin
                              size={17}
                              className="mt-0.5 shrink-0 text-[#16A34A]"
                            />

                            <div>
                              <p className="text-xs font-semibold text-[#697D76]">
                                Classroom
                              </p>

                              <p className="font-bold text-[#0A1714]">
                                {item.room_number || 'Not assigned'}
                              </p>
                            </div>
                          </div>

                          {/* Building */}
                          <div className="flex items-start gap-2.5 text-sm text-[#52635D]">
                            <Building2
                              size={17}
                              className="mt-0.5 shrink-0 text-[#16A34A]"
                            />

                            <div>
                              <p className="text-xs font-semibold text-[#697D76]">
                                Building
                              </p>

                              <p className="font-bold text-[#0A1714]">
                                {item.building_name || 'Not assigned'}
                              </p>
                            </div>
                          </div>

                          {/* Credits */}
                          <div className="flex items-start gap-2.5 text-sm text-[#52635D]">
                            <GraduationCap
                              size={17}
                              className="mt-0.5 shrink-0 text-[#16A34A]"
                            />

                            <div>
                              <p className="text-xs font-semibold text-[#697D76]">
                                Credits
                              </p>

                              <p className="font-bold text-[#0A1714]">
                                {item.credits ?? '—'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer Note */}
      <div className="rounded-3xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 sm:p-5">
        <p className="text-sm font-medium text-[#163029]">
          <strong className="font-extrabold text-[#15803D]">Note:</strong> Your
          timetable is based on your assigned batch and enrolled courses, using
          the latest academic schedule published by the administration.
        </p>
      </div>
    </div>
  )
}

export default Timetable