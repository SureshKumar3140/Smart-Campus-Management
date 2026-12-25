import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  Clock,
  MapPin,
  BookOpen,
  GraduationCap,
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Filter,
  Sparkles,
} from 'lucide-react'

import studentExaminationService from '../../services/studentExaminationService'

const controlClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

const formatDate = (dateString) => {
  if (!dateString) return '—'

  return new Date(`${dateString}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const formatTime = (timeString) => {
  if (!timeString) return '—'

  const [hours, minutes] = timeString.split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

const statusStyles = {
  Upcoming: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
  Today: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  Completed: 'bg-[#F0FDF4] text-[#15803D] border-[#86EFAC]',
}

function SummaryCard({ title, value, icon: Icon, styleConfig }) {
  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${styleConfig.hoverBorder}`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${styleConfig.ribbon}`}
      />

      <div className="mt-1 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-[#52635D]">{title}</p>
          <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {value}
          </h3>
        </div>

        <div
          className={`rounded-2xl p-3.5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${styleConfig.icon}`}
        >
          <Icon size={23} />
        </div>
      </div>
    </div>
  )
}

export default function StudentExaminations() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [academicYear, setAcademicYear] = useState('')
  const [semester, setSemester] = useState('')

  const heroRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const fetchExaminations = async () => {
    try {
      setLoading(true)
      setError('')

      const params = {}

      if (academicYear.trim()) {
        params.academic_year = academicYear.trim()
      }

      if (semester) {
        params.semester = Number(semester)
      }

      const response =
        await studentExaminationService.getMyExaminations(params)

      setData(response.data)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load examination schedules. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExaminations()
  }, [])

  const handleApplyFilters = () => {
    fetchExaminations()
  }

  const handleClearFilters = () => {
    setAcademicYear('')
    setSemester('')

    // Fetch all schedules without filters.
    setTimeout(() => {
      fetchExaminations()
    }, 0)
  }

  const examinations = data?.examinations || []
  const summary = data?.summary || {}

  return (
    <div className="space-y-6">
      {/* Page Header */}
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
              Assessments & Venues
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Examination Schedule
            </h1>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              View your upcoming and completed examinations.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchExaminations}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={`text-[#86EFAC] ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Student Information */}
      {data?.student && (
        <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-3.5 text-[#15803D]">
              <GraduationCap size={24} />
            </div>

            <div>
              <h2 className="text-base font-extrabold text-[#0A1714]">
                {data.student.first_name} {data.student.last_name || ''}
              </h2>

              <p className="mt-0.5 text-sm font-medium text-[#52635D]">
                Registration Number:{' '}
                <span className="font-bold text-[#0A1714]">
                  {data.student.registration_number || '—'}
                </span>
              </p>

              <p className="mt-0.5 text-sm font-medium text-[#52635D]">
                Current Semester:{' '}
                <span className="font-bold text-[#15803D]">
                  {data.student.current_semester}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Total Examinations"
          value={summary.total_examinations ?? 0}
          icon={ClipboardList}
          styleConfig={{
            icon: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
            ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
            hoverBorder: 'hover:border-[#4ADE80]',
          }}
        />

        <SummaryCard
          title="Upcoming Examinations"
          value={summary.upcoming_examinations ?? 0}
          icon={CalendarDays}
          styleConfig={{
            icon: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
            ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
            hoverBorder: 'hover:border-[#2DD4BF]',
          }}
        />

        <SummaryCard
          title="Completed Examinations"
          value={summary.completed_examinations ?? 0}
          icon={CheckCircle2}
          styleConfig={{
            icon: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
            ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
            hoverBorder: 'hover:border-[#A3E635]',
          }}
        />
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <Filter size={17} />
          </span>
          <h2 className="text-base font-extrabold text-[#0A1714]">
            Filter Examinations
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#52635D]">
              Academic Year
            </label>

            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="e.g. 2026-2027"
              className={controlClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#52635D]">
              Semester
            </label>

            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className={controlClass}
            >
              <option value="">All Semesters</option>

              {Array.from({ length: 12 }, (_, i) => i + 1).map((value) => (
                <option key={value} value={value}>
                  Semester {value}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2.5">
            <button
              type="button"
              onClick={handleApplyFilters}
              disabled={loading}
              className="flex-1 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] disabled:opacity-50 disabled:hover:translate-y-0"
            >
              Apply Filters
            </button>

            <button
              type="button"
              onClick={handleClearFilters}
              disabled={loading}
              className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#163029] transition hover:bg-[#F0FDF4] disabled:opacity-50"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-500" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Examination Schedule */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-[#0A1714]">
            Examination Details
          </h2>

          <p className="mt-1 text-sm text-[#5F706A]">
            Your examination dates, timings and allocated classrooms.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <RefreshCw size={28} className="animate-spin text-[#16A34A]" />
            <p className="mt-3 text-sm font-bold text-[#163029]">
              Loading examination schedules...
            </p>
          </div>
        ) : examinations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16">
            <div className="rounded-2xl bg-[#F0FDF4] p-4 text-[#16A34A]">
              <CalendarDays size={30} />
            </div>

            <h3 className="mt-4 text-base font-extrabold text-[#0A1714]">
              No Examinations Found
            </h3>

            <p className="mt-1 text-center text-sm text-[#5F706A]">
              No examination schedules are currently available for the selected filters.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                    <th className="px-5 py-4">Course</th>
                    <th className="px-5 py-4">Examination</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Time</th>
                    <th className="px-5 py-4">Venue</th>
                    <th className="px-5 py-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E7EFEA] bg-white">
                  {examinations.map((exam) => (
                    <tr
                      key={exam.exam_schedule_id}
                      className="transition-colors hover:bg-[#F7FCF9]"
                    >
                      <td className="px-5 py-4">
                        <span className="inline-block rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-xs font-extrabold text-[#15803D]">
                          {exam.course_code}
                        </span>

                        <p className="mt-1.5 font-bold text-[#0A1714]">
                          {exam.course_name}
                        </p>

                        <p className="mt-0.5 text-xs font-semibold text-[#697D76]">
                          {exam.credits} Credits
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-bold text-[#0A1714]">
                          {exam.examination_name}
                        </p>

                        <p className="mt-1 text-xs font-medium text-[#52635D]">
                          {exam.examination_type}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#52635D]">
                        {formatDate(exam.exam_date)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#52635D]">
                        {formatTime(exam.start_time)}
                        <span className="mx-1 text-[#8FA39C]">–</span>
                        {formatTime(exam.end_time)}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-bold text-[#0A1714]">
                          {exam.building_name || 'Building not specified'}
                        </p>

                        <p className="mt-1 text-xs font-semibold text-[#15803D]">
                          Room {exam.room_number}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${
                            statusStyles[exam.schedule_status] ||
                            'border-[#E2EBE7] bg-[#F8FBF9] text-[#52635D]'
                          }`}
                        >
                          {exam.schedule_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile and Tablet Cards */}
            <div className="divide-y divide-[#E7EFEA] lg:hidden">
              {examinations.map((exam) => (
                <div key={exam.exam_schedule_id} className="space-y-3 p-5 hover:bg-[#F7FCF9]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-xs font-extrabold text-[#15803D]">
                        {exam.course_code}
                      </span>

                      <h3 className="mt-1.5 font-extrabold text-[#0A1714]">
                        {exam.course_name}
                      </h3>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                        statusStyles[exam.schedule_status] ||
                        'border-[#E2EBE7] bg-[#F8FBF9] text-[#52635D]'
                      }`}
                    >
                      {exam.schedule_status}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-[#52635D]">
                    {exam.examination_name} · {exam.examination_type}
                  </p>

                  <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                    <div className="flex items-center gap-2 font-medium text-[#52635D]">
                      <CalendarDays size={16} className="text-[#16A34A]" />
                      {formatDate(exam.exam_date)}
                    </div>

                    <div className="flex items-center gap-2 font-medium text-[#52635D]">
                      <Clock size={16} className="text-[#16A34A]" />
                      {formatTime(exam.start_time)} – {formatTime(exam.end_time)}
                    </div>

                    <div className="flex items-center gap-2 font-medium text-[#52635D] sm:col-span-2">
                      <MapPin size={16} className="text-[#16A34A]" />
                      {exam.building_name || 'Building not specified'}, Room{' '}
                      {exam.room_number}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Academic Information */}
      {data?.student && (
        <div className="flex items-start gap-3 rounded-3xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 sm:p-5">
          <div className="mt-0.5 shrink-0 rounded-xl bg-[#DCFCE7] p-2 text-[#15803D]">
            <BookOpen size={20} />
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-[#0A1714]">
              Examination Information
            </h3>

            <p className="mt-1 text-sm text-[#52635D]">
              Please check your examination date, reporting time and allocated
              classroom carefully. Contact your department for any schedule
              discrepancies.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}