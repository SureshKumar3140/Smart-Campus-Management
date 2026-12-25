import { useEffect, useRef, useState } from 'react'

import {
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock3,
  TrendingUp,
  BookOpen,
  AlertTriangle,
  RefreshCw,
  ClipboardCheck,
  Sparkles,
} from 'lucide-react'

import { getStudentAttendance } from '../../services/studentservice'
import { useAuth } from '../../context/AuthContext'

const formatDate = (value) => {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const formatTime = (value) => {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getStatusStyle = (status) => {
  const value = String(status || '').toLowerCase()

  if (value === 'present') {
    return 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'
  }

  if (value === 'absent') {
    return 'border border-red-200 bg-red-50 text-red-700'
  }

  if (value === 'late') {
    return 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
  }

  return 'border border-[#E2EBE7] bg-[#F8FBF9] text-[#52635D]'
}

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  const colorStyles = {
    blue: {
      icon: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hover: 'hover:border-[#2DD4BF]',
    },
    green: {
      icon: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hover: 'hover:border-[#4ADE80]',
    },
    red: {
      icon: 'bg-gradient-to-br from-red-100 to-rose-100 text-red-600',
      ribbon: 'from-red-500 via-rose-400 to-red-600',
      hover: 'hover:border-red-300',
    },
    amber: {
      icon: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hover: 'hover:border-[#FBBF24]',
    },
  }

  const palette = colorStyles[color] || colorStyles.green

  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${palette.hover}`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${palette.ribbon}`}
      />

      <div className="mt-1 flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-[#52635D]">{title}</p>

          <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {value}
          </h3>

          <p className="mt-1 text-xs font-medium text-[#697D76]">{subtitle}</p>
        </div>

        <div
          className={`rounded-2xl p-3.5 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${palette.icon}`}
        >
          <Icon size={22} />
        </div>
      </div>
    </div>
  )
}

function AttendanceBar({ percentage }) {
  const value = Math.min(100, Math.max(0, Number(percentage) || 0))

  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-extrabold text-[#0A1714]">
          {value.toFixed(2)}%
        </span>

        <span className="text-xs font-semibold text-[#5F706A]">
          Required: 75%
        </span>
      </div>

      <div className="relative h-2.5 overflow-hidden rounded-full bg-[#E7EFEA]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            value >= 75
              ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A]'
              : 'bg-gradient-to-r from-[#F59E0B] to-[#D97706]'
          }`}
          style={{ width: `${value}%` }}
        />

        <div
          className="absolute bottom-0 top-0 w-0.5 bg-[#163029]"
          style={{ left: '75%' }}
          title="75% requirement"
        />
      </div>
    </div>
  )
}

export default function Attendance() {
  const { user } = useAuth()
  const studentId = user?.student_id

  const [attendance, setAttendance] = useState(null)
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

  const fetchAttendance = async () => {
    if (!studentId) {
      setError('Your account is not linked to a student record.')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')

      const data = await getStudentAttendance(studentId)
      setAttendance(data)
    } catch (err) {
      console.error('Attendance loading error:', err)

      setError(
        err.response?.data?.detail ||
          'Unable to load attendance information. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAttendance()
  }, [studentId])

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="rounded-3xl border border-[#CBE6D8] bg-white px-8 py-7 text-center shadow-[0_12px_32px_-10px_rgba(10,23,20,0.08)]">
          <RefreshCw
            className="mx-auto animate-spin text-[#16A34A]"
            size={32}
          />

          <p className="mt-3 text-sm font-bold text-[#163029]">
            Loading attendance...
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-red-200 bg-white p-8 text-center shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <AlertTriangle className="mx-auto text-red-500" size={36} />

        <h2 className="mt-3 text-lg font-extrabold text-[#0A1714]">
          Unable to load attendance
        </h2>

        <p className="mt-2 text-sm text-[#5F706A]">{error}</p>

        <button
          type="button"
          onClick={fetchAttendance}
          className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:from-[#4ADE80] hover:to-[#22C55E]"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    )
  }

  const summary = attendance?.summary || {}
  const subjects = attendance?.subjects || []
  const history = attendance?.history || []

  const total = Number(summary.total_classes || 0)
  const present = Number(summary.present || 0)
  const absent = Number(summary.absent || 0)
  const late = Number(summary.late || 0)
  const percentage = Number(summary.attendance_percentage || 0)
  const requirement = Number(summary.attendance_requirement || 75)

  const hasRecords = total > 0

  return (
    <div className="space-y-7">
      {/* Page heading */}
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
            background: `radial-gradient(400px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Academic Standing
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#4ADE80]/30 bg-white/10 text-[#86EFAC]">
                <ClipboardCheck size={24} />
              </div>

              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
                  My Attendance
                </h1>

                <p className="mt-0.5 text-sm text-[#A7BDB5]">
                  Track your class attendance and subject-wise performance.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchAttendance}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15"
          >
            <RefreshCw size={16} className="text-[#86EFAC]" />
            Refresh
          </button>
        </div>
      </div>

      {/* No attendance message */}
      {!hasRecords && (
        <div className="rounded-3xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 shadow-[0_4px_18px_rgba(10,23,20,0.03)]">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
              <CalendarDays size={22} />
            </span>

            <div>
              <h2 className="font-extrabold text-[#0A1714]">
                No attendance recorded yet
              </h2>

              <p className="mt-1 text-sm leading-6 text-[#52635D]">
                Your attendance records will appear here after your faculty
                members start marking attendance for your enrolled courses.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Overall attendance */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-3xl border border-[#E2EBE7] bg-white p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)] lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5F706A]">
                Overall Attendance
              </p>

              <h2 className="mt-2 text-4xl font-extrabold tracking-tight text-[#0A1714]">
                {percentage.toFixed(2)}%
              </h2>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-4 text-[#15803D]">
              <TrendingUp size={28} />
            </div>
          </div>

          <div className="mt-6">
            <AttendanceBar percentage={percentage} />
          </div>

          <div className="mt-5 flex items-center gap-2 text-sm">
            {hasRecords ? (
              percentage >= requirement ? (
                <>
                  <CheckCircle2 size={18} className="shrink-0 text-[#16A34A]" />

                  <span className="font-bold text-[#15803D]">
                    You meet the minimum attendance requirement.
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle size={18} className="shrink-0 text-[#D97706]" />

                  <span className="font-bold text-[#B45309]">
                    Your attendance is below the {requirement}% requirement.
                  </span>
                </>
              )
            ) : (
              <span className="font-medium text-[#5F706A]">
                Attendance status will be calculated after records are added.
              </span>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[#E2EBE7] bg-white p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5F706A]">
            Attendance Summary
          </p>

          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-[#52635D]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
                Present
              </span>

              <span className="font-extrabold text-[#0A1714]">{present}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-[#52635D]">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                Absent
              </span>

              <span className="font-extrabold text-[#0A1714]">{absent}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-[#52635D]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                Late
              </span>

              <span className="font-extrabold text-[#0A1714]">{late}</span>
            </div>

            <div className="border-t border-dashed border-[#DCE7E2] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#163029]">
                  Total Classes
                </span>

                <span className="text-lg font-extrabold text-[#0A1714]">
                  {total}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Classes"
          value={total}
          subtitle="Classes recorded"
          icon={BookOpen}
          color="blue"
        />

        <StatCard
          title="Present"
          value={present}
          subtitle="Classes attended"
          icon={CheckCircle2}
          color="green"
        />

        <StatCard
          title="Absent"
          value={absent}
          subtitle="Classes missed"
          icon={XCircle}
          color="red"
        />

        <StatCard
          title="Late"
          value={late}
          subtitle="Late arrivals"
          icon={Clock3}
          color="amber"
        />
      </div>

      {/* Subject-wise attendance */}
      <section className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-[#0A1714]">
            Subject-wise Attendance
          </h2>

          <p className="mt-1 text-sm text-[#5F706A]">
            Attendance percentage for each enrolled subject with recorded sessions.
          </p>
        </div>

        {subjects.length === 0 ? (
          <div className="p-10 text-center">
            <BookOpen className="mx-auto text-[#86EFAC]" size={36} />

            <p className="mt-3 font-bold text-[#0A1714]">
              No subject attendance available
            </p>

            <p className="mt-1 text-sm text-[#5F706A]">
              Subject-wise details will appear when attendance is recorded.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E7EFEA]">
            {subjects.map((subject) => (
              <div
                key={subject.course_id}
                className="grid grid-cols-1 gap-4 p-5 transition-colors hover:bg-[#F7FCF9] sm:grid-cols-12 sm:items-center sm:p-6"
              >
                <div className="sm:col-span-4">
                  <p className="font-bold text-[#0A1714]">
                    {subject.course_name}
                  </p>

                  <p className="mt-1 text-xs font-semibold text-[#697D76]">
                    {subject.course_code} · {subject.credits} Credits
                  </p>
                </div>

                <div className="sm:col-span-5">
                  <AttendanceBar
                    percentage={subject.attendance_percentage}
                  />
                </div>

                <div className="flex justify-between text-sm sm:col-span-3 sm:justify-end sm:gap-5">
                  <div className="text-center">
                    <p className="font-extrabold text-[#15803D]">
                      {subject.attended ??
                        Number(subject.present || 0) +
                          Number(subject.late || 0)}
                    </p>

                    <p className="text-xs font-medium text-[#697D76]">Attended</p>
                  </div>

                  <div className="text-center">
                    <p className="font-extrabold text-[#0A1714]">
                      {subject.total_classes}
                    </p>

                    <p className="text-xs font-medium text-[#697D76]">Total</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Attendance history */}
      <section className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-[#0A1714]">
            Attendance History
          </h2>

          <p className="mt-1 text-sm text-[#5F706A]">
            Your recently recorded attendance sessions.
          </p>
        </div>

        {history.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarDays className="mx-auto text-[#86EFAC]" size={36} />

            <p className="mt-3 font-bold text-[#0A1714]">
              No attendance history
            </p>

            <p className="mt-1 text-sm text-[#5F706A]">
              Your attendance history will be displayed here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead>
                <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Subject</th>
                  <th className="px-6 py-4">Faculty</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Marked At</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA] bg-white">
                {history.map((record) => (
                  <tr
                    key={record.attendance_id}
                    className="transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-6 py-4 text-sm font-semibold text-[#52635D]">
                      {formatDate(record.attendance_date)}
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-[#0A1714]">
                        {record.course_name}
                      </p>

                      <p className="text-xs font-semibold text-[#697D76]">
                        {record.course_code}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-sm font-medium text-[#52635D]">
                      {record.faculty_first_name
                        ? `${record.faculty_first_name} ${record.faculty_last_name || ''}`
                        : '—'}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${getStatusStyle(record.status)}`}
                      >
                        {record.status}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-xs font-semibold text-[#5F706A]">
                      {formatTime(record.marked_at) || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}