import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Users,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  RefreshCw,
  Mail,
  Building2,
  Sparkles,
} from 'lucide-react'

import api from '../../services/api'

function Dashboard() {
  const [profile, setProfile] = useState(null)
  const [stats, setStats] = useState(null)
  const [courses, setCourses] = useState([])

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

  const loadDashboard = async () => {
    try {
      setLoading(true)
      setError('')

      const [profileResponse, statsResponse, coursesResponse] =
        await Promise.all([
          api.get('/faculty/me'),
          api.get('/faculty/dashboard'),
          api.get('/faculty/courses'),
        ])

      setProfile(profileResponse.data)
      setStats(statsResponse.data)
      setCourses(
        Array.isArray(coursesResponse.data)
          ? coursesResponse.data
          : coursesResponse.data.courses || []
      )
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load faculty dashboard.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#CBE6D8] bg-white p-8 font-bold text-[#163029] shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        Loading faculty dashboard...
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-red-200 bg-white p-8 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <p className="font-semibold text-red-600">{error}</p>

        <button
          type="button"
          onClick={loadDashboard}
          className="mt-4 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)] transition hover:from-[#4ADE80] hover:to-[#22C55E]"
        >
          Retry
        </button>
      </div>
    )
  }

  const cards = [
    {
      label: 'Assigned Courses',
      value: stats?.total_courses ?? 0,
      icon: BookOpen,
      color: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
    },
    {
      label: 'Students',
      value: stats?.total_students ?? 0,
      icon: Users,
      color: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
    },
    {
      label: "Today's Classes",
      value: stats?.classes_today ?? 0,
      icon: CalendarDays,
      color: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
    },
    {
      label: 'Attendance Marked Today',
      value: stats?.attendance_marked_today ?? 0,
      icon: ClipboardCheck,
      color: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hoverBorder: 'hover:border-[#FBBF24]',
    },
  ]

  return (
    <div className="space-y-8">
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

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Faculty Workspace
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Faculty Dashboard
            </h1>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              Welcome back, {profile?.first_name}.
              Here's your academic overview.
            </p>
          </div>

          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15"
          >
            <RefreshCw size={16} className="text-[#86EFAC]" />
            Refresh
          </button>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon

          return (
            <div
              key={card.label}
              className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${card.hoverBorder}`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${card.ribbon}`}
              />
              <div className="mt-1 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#52635D]">
                    {card.label}
                  </p>

                  <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                    {card.value}
                  </h2>
                </div>

                <div
                  className={`rounded-2xl p-3.5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${card.color}`}
                >
                  <Icon size={23} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* PROFILE */}
      <section className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
            <GraduationCap size={21} />
          </span>

          <h2 className="text-lg font-extrabold text-[#0A1714]">
            Faculty Information
          </h2>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9]/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
              Faculty Name
            </p>
            <p className="mt-1 font-bold text-[#0A1714]">
              {profile?.first_name} {profile?.last_name}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9]/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
              Employee ID
            </p>
            <p className="mt-1 font-bold text-[#0A1714]">
              {profile?.employee_id}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9]/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
              Designation
            </p>
            <p className="mt-1 font-bold text-[#0A1714]">
              {profile?.designation}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9]/70 p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#697D76]">
              <Mail size={15} className="text-[#16A34A]" /> Email
            </p>
            <p className="mt-1 font-semibold text-[#0A1714]">
              {profile?.email}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9]/70 p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#697D76]">
              <Building2 size={15} className="text-[#16A34A]" /> Department
            </p>
            <p className="mt-1 font-semibold text-[#0A1714]">
              {profile?.department_name}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9]/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
              Phone
            </p>
            <p className="mt-1 font-semibold text-[#0A1714]">
              {profile?.phone || 'Not provided'}
            </p>
          </div>
        </div>
      </section>

      {/* ASSIGNED COURSES */}
      <section className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
              <BookOpen size={20} />
            </span>

            <h2 className="text-lg font-extrabold text-[#0A1714]">
              Assigned Courses
            </h2>
          </div>

          <span className="rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-3.5 py-1 text-xs font-bold text-[#15803D]">
            {courses.length} Courses
          </span>
        </div>

        <div className="mt-5 overflow-x-auto rounded-2xl border border-[#E7EFEA]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <th className="px-4 py-3.5">Course Code</th>
                <th className="px-4 py-3.5">Course Name</th>
                <th className="px-4 py-3.5">Program</th>
                <th className="px-4 py-3.5">Semester</th>
                <th className="px-4 py-3.5">Credits</th>
                <th className="px-4 py-3.5">Students</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E7EFEA] bg-white">
              {courses.map((course) => (
                <tr
                  key={course.course_id}
                  className="transition-colors hover:bg-[#F7FCF9]"
                >
                  <td className="px-4 py-4 font-extrabold text-[#15803D]">
                    {course.course_code}
                  </td>

                  <td className="px-4 py-4 font-bold text-[#0A1714]">
                    {course.course_name}
                  </td>

                  <td className="px-4 py-4 font-semibold text-[#52635D]">
                    {course.program_code}
                  </td>

                  <td className="px-4 py-4 font-semibold text-[#52635D]">
                    {course.semester}
                  </td>

                  <td className="px-4 py-4 font-bold text-[#0A1714]">
                    {course.credits}
                  </td>

                  <td className="px-4 py-4 font-semibold text-[#52635D]">
                    {course.enrolled_students}
                  </td>
                </tr>
              ))}

              {courses.length === 0 && (
                <tr>
                  <td
                    colSpan="6"
                    className="px-4 py-8 text-center font-medium text-[#5F706A]"
                  >
                    No assigned courses found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ATTENDANCE SUMMARY */}
      <section className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
            <ClipboardCheck size={20} />
          </span>

          <h2 className="text-lg font-extrabold text-[#0A1714]">
            Attendance Summary
          </h2>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
              Total Attendance Records
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#0A1714]">
              {stats?.total_attendance ?? 0}
            </p>
          </div>

          <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
              Total Present
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#15803D]">
              {stats?.total_present ?? 0}
            </p>
          </div>

          <div className="rounded-2xl border border-[#99F6E4] bg-[#F0FDFA] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Attendance Percentage
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#0F766E]">
              {stats?.attendance_percentage ?? 0}%
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Dashboard