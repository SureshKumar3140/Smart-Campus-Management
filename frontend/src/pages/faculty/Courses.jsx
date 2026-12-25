import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Search,
  Users,
  GraduationCap,
  RefreshCw,
  Sparkles,
} from 'lucide-react'

import api from '../../services/api'

const controlClass =
  'rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

export default function FacultyCourses() {
  const [courses, setCourses] = useState([])
  const [search, setSearch] = useState('')
  const [semester, setSemester] = useState('all')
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

  const fetchCourses = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/faculty/courses')

      const data = response.data

      setCourses(
        Array.isArray(data)
          ? data
          : data.courses || []
      )
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load courses. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCourses()
  }, [])

  const semesters = useMemo(() => {
    return [...new Set(courses.map((course) => course.semester))].sort(
      (a, b) => a - b
    )
  }, [courses])

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        course.course_code?.toLowerCase().includes(searchText) ||
        course.course_name?.toLowerCase().includes(searchText) ||
        course.program_name?.toLowerCase().includes(searchText)

      const matchesSemester =
        semester === 'all' ||
        String(course.semester) === semester

      return matchesSearch && matchesSemester
    })
  }, [courses, search, semester])

  const totalStudents = courses.reduce(
    (total, course) => total + (course.enrolled_students || 0),
    0
  )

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
            background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.25), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Faculty Teaching Load
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              My Courses
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              View and manage your assigned courses.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchCourses}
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

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#2DD4BF] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">Assigned Courses</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {courses.length}
              </h2>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] p-3.5 text-[#0F766E] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <BookOpen size={23} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#4ADE80] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#16A34A]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">Enrolled Students</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {totalStudents}
              </h2>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-3.5 text-[#15803D] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <Users size={23} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A3E635] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#84CC16] via-[#A3E635] to-[#65A30D]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">Programs</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {new Set(courses.map((course) => course.program_id)).size}
              </h2>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] p-3.5 text-[#3F6212] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <GraduationCap size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* Search and filter */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:flex-row sm:px-5">
        <div className="group relative flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
          />

          <input
            type="text"
            placeholder="Search by course code, name or program..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${controlClass} w-full py-2.5 pl-10 pr-4`}
          />
        </div>

        <select
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
          className={`${controlClass} px-4 py-2.5`}
        >
          <option value="all">All Semesters</option>

          {semesters.map((item) => (
            <option key={item} value={String(item)}>
              Semester {item}
            </option>
          ))}
        </select>
      </div>

      {/* Course list */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 px-5 py-4 sm:px-6">
          <h2 className="font-extrabold text-[#0A1714]">
            Assigned Courses
          </h2>
          <p className="mt-1 text-xs font-semibold text-[#5F706A]">
            Showing {filteredCourses.length} of {courses.length} courses
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <RefreshCw className="animate-spin text-[#16A34A]" size={25} />
            <span className="ml-3 text-sm font-bold text-[#163029]">
              Loading courses...
            </span>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-red-600">{error}</p>
            <button
              type="button"
              onClick={fetchCourses}
              className="mt-4 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2 text-sm font-bold text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)] transition hover:from-[#4ADE80] hover:to-[#22C55E]"
            >
              Try Again
            </button>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="py-16 text-center">
            <BookOpen className="mx-auto text-[#86EFAC]" size={36} />
            <p className="mt-3 font-extrabold text-[#0A1714]">
              No courses found
            </p>
            <p className="mt-1 text-sm text-[#5F706A]">
              Try changing your search or semester filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                  <th className="px-5 py-4">Course</th>
                  <th className="px-5 py-4">Program</th>
                  <th className="px-5 py-4">Semester</th>
                  <th className="px-5 py-4">Credits</th>
                  <th className="px-5 py-4">Students</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA] bg-white">
                {filteredCourses.map((course) => (
                  <tr
                    key={course.course_id}
                    className="transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-extrabold text-[#15803D]">
                        {course.course_code}
                      </p>
                      <p className="mt-1 font-semibold text-[#0A1714]">
                        {course.course_name}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-bold text-[#0A1714]">
                        {course.program_name}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#5F706A]">
                        {course.program_code}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#15803D]">
                        Semester {course.semester}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-bold text-[#0A1714]">
                      {course.credits}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 font-semibold text-[#52635D]">
                        <Users size={15} className="text-[#16A34A]" />
                        {course.enrolled_students}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}