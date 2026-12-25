import { useEffect, useMemo, useRef, useState } from 'react'

import {
  BookOpen,
  Search,
  GraduationCap,
  UserRound,
  Award,
  BookMarked,
  Sparkles,
} from 'lucide-react'

import { getStudentCourses } from '../../services/studentservice'
import { useAuth } from '../../context/AuthContext'

const controlClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

function Courses() {
  const { user } = useAuth()
  const studentId = user?.student_id

  const [courses, setCourses] = useState([])
  const [currentSemester, setCurrentSemester] = useState(1)
  const [search, setSearch] = useState('')
  const [semesterFilter, setSemesterFilter] = useState('All')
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

  useEffect(() => {
    const loadCourses = async () => {
      if (!studentId) {
        setError('Your account is not linked to a student record.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')

        const data = await getStudentCourses(studentId)

        setCourses(data.courses || [])
        setCurrentSemester(data.current_semester || 1)
      } catch (err) {
        console.error('Courses loading error:', err)

        setError(
          err.response?.data?.detail ||
            'Unable to load courses. Please check the backend connection.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadCourses()
  }, [studentId])

  const semesters = useMemo(() => {
    return [...new Set(courses.map((course) => course.semester))]
      .filter(Boolean)
      .sort((a, b) => a - b)
  }, [courses])

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        course.course_name?.toLowerCase().includes(searchText) ||
        course.course_code?.toLowerCase().includes(searchText) ||
        `${course.faculty_first_name || ''} ${course.faculty_last_name || ''}`
          .toLowerCase()
          .includes(searchText)

      const matchesSemester =
        semesterFilter === 'All' ||
        String(course.semester) === semesterFilter

      return matchesSearch && matchesSemester
    })
  }, [courses, search, semesterFilter])

  const totalCredits = courses.reduce(
    (total, course) => total + (Number(course.credits) || 0),
    0
  )

  const activeCourses = courses.filter(
    (course) => course.enrollment_status?.toLowerCase() === 'active'
  ).length

  const formatDate = (date) => {
    if (!date) return '—'

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return '—'

    return parsedDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#CBE6D8] bg-white p-10 text-center shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <p className="text-sm font-bold text-[#163029]">
          Loading your courses...
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <h2 className="font-extrabold text-red-700">
          Unable to load courses
        </h2>

        <p className="mt-2 text-sm font-medium text-red-600">{error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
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

        <div className="relative z-10">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
            <Sparkles size={12} className="animate-pulse" />
            Curriculum & Enrollment
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
            My Courses
          </h1>

          <p className="mt-1 text-sm text-[#A7BDB5]">
            View your enrolled courses, credits and faculty information.
          </p>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#2DD4BF] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">Total Courses</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {courses.length}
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
              <p className="text-sm font-semibold text-[#52635D]">Total Credits</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {totalCredits}
              </h2>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] p-3.5 text-[#3F6212] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <Award size={23} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#4ADE80] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#16A34A]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">Active Courses</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {activeCourses}
              </h2>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-3.5 text-[#15803D] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <BookMarked size={23} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#FBBF24] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#D97706]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">Current Semester</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {currentSemester}
              </h2>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] p-3.5 text-[#B45309] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <GraduationCap size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:flex-row sm:items-center sm:justify-between">
        <div className="group relative w-full sm:max-w-md">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
          />

          <input
            type="text"
            placeholder="Search by course or faculty..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${controlClass} pl-10`}
          />
        </div>

        <select
          value={semesterFilter}
          onChange={(e) => setSemesterFilter(e.target.value)}
          className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-4 py-2.5 text-sm font-bold text-[#163029] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20 sm:w-auto"
        >
          <option value="All">All Semesters</option>

          {semesters.map((semester) => (
            <option key={semester} value={String(semester)}>
              Semester {semester}
            </option>
          ))}
        </select>
      </div>

      {/* Course List */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#0A1714]">
              Enrolled Courses
            </h2>

            <p className="mt-0.5 text-xs font-semibold text-[#5F706A]">
              {filteredCourses.length} course(s) found
            </p>
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#CBE6D8] bg-white px-6 py-14 text-center shadow-[0_4px_18px_rgba(10,23,20,0.03)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#16A34A]">
              <BookOpen size={30} />
            </div>

            <h3 className="mt-4 text-lg font-extrabold text-[#0A1714]">
              {courses.length === 0
                ? 'No courses enrolled yet'
                : 'No matching courses found'}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-[#5F706A]">
              {courses.length === 0
                ? 'Your enrolled courses will appear here once the administration assigns courses to your student account.'
                : 'Try changing your search or semester filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredCourses.map((course) => {
              const facultyName = [
                course.faculty_first_name,
                course.faculty_last_name,
              ]
                .filter(Boolean)
                .join(' ')

              return (
                <div
                  key={course.enrollment_id}
                  className="group overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#4ADE80] hover:shadow-[0_18px_34px_-10px_rgba(34,197,94,0.16)]"
                >
                  <div className="h-1.5 bg-gradient-to-r from-[#22C55E] via-[#14B8A6] to-[#16A34A]" />

                  <div className="p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-block rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-xs font-extrabold text-[#15803D]">
                          {course.course_code}
                        </span>

                        <h3 className="mt-3 text-lg font-extrabold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                          {course.course_name}
                        </h3>
                      </div>

                      <div className="shrink-0 rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-3 text-[#15803D] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                        <BookOpen size={22} />
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-4 border-y border-dashed border-[#DCE7E2] py-4">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">Credits</p>
                        <p className="mt-1 font-extrabold text-[#0A1714]">
                          {course.credits ?? '—'}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">Semester</p>
                        <p className="mt-1 font-extrabold text-[#0A1714]">
                          {course.semester
                            ? `Semester ${course.semester}`
                            : '—'}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">Enrollment Date</p>
                        <p className="mt-1 text-sm font-bold text-[#0A1714]">
                          {formatDate(course.enrollment_date)}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">Status</p>
                        <span className="mt-1 inline-block rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-bold capitalize text-[#15803D]">
                          {course.enrollment_status || 'Enrolled'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-2.5 text-[#15803D]">
                        <UserRound size={19} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                          Assigned Faculty
                        </p>

                        <p className="mt-0.5 truncate text-sm font-bold text-[#0A1714]">
                          {facultyName || 'Faculty not assigned'}
                        </p>

                        <p className="truncate text-xs font-medium text-[#5F706A]">
                          {course.faculty_designation || course.faculty_email || ''}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default Courses