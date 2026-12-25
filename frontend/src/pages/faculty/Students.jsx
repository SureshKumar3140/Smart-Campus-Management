import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  Users,
  BookOpen,
  RefreshCw,
  Mail,
  GraduationCap,
  AlertCircle,
  Sparkles,
} from 'lucide-react'
import api from '../../services/api'

const controlClass =
  'rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

export default function FacultyStudents() {
  const [students, setStudents] = useState([])
  const [courses, setCourses] = useState([])
  const [search, setSearch] = useState('')
  const [selectedCourse, setSelectedCourse] = useState('all')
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

  const fetchStudents = async () => {
    try {
      setLoading(true)
      setError('')

      const [studentsResponse, coursesResponse] = await Promise.all([
        api.get('/faculty/students'),
        api.get('/faculty/courses'),
      ])

      const studentData = Array.isArray(studentsResponse.data)
        ? studentsResponse.data
        : studentsResponse.data?.students || []

      const courseData = Array.isArray(coursesResponse.data)
        ? coursesResponse.data
        : coursesResponse.data?.courses || []

      setStudents(studentData)
      setCourses(courseData)
    } catch (err) {
      console.error('Faculty students loading error:', err)

      setError(
        err.response?.data?.detail ||
          'Unable to load students. Please try again.'
      )

      setStudents([])
      setCourses([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStudents()
  }, [])

  const getRegistrationNumber = (student) =>
    student.registration_number || student.roll_number || '—'

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase()

    return students.filter((student) => {
      const fullName =
        `${student.first_name || ''} ${student.last_name || ''}`.trim()

      const registrationNumber = getRegistrationNumber(student)

      const matchesSearch =
        !query ||
        fullName.toLowerCase().includes(query) ||
        registrationNumber.toLowerCase().includes(query) ||
        (student.email || '').toLowerCase().includes(query) ||
        (student.course_code || '').toLowerCase().includes(query) ||
        (student.course_name || '').toLowerCase().includes(query)

      const matchesCourse =
        selectedCourse === 'all' ||
        String(student.course_id) === selectedCourse

      return matchesSearch && matchesCourse
    })
  }, [students, search, selectedCourse])

  const uniqueStudents = useMemo(
    () => new Set(students.map((student) => student.student_id)).size,
    [students]
  )

  const formatName = (student) =>
    `${student.first_name || ''} ${student.last_name || ''}`.trim()

  return (
    <div className="space-y-6">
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
              Class Roster & Enrollments
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              My Students
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              View students enrolled in your assigned courses.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchStudents}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#4ADE80] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#16A34A]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">
                Unique Students
              </p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {loading ? '—' : uniqueStudents}
              </p>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-3.5 text-[#15803D] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <Users size={22} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#2DD4BF] hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]" />
          <div className="mt-1 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#52635D]">
                Assigned Courses
              </p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                {loading ? '—' : courses.length}
              </p>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] p-3.5 text-[#0F766E] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
              <BookOpen size={22} />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:px-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="group relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, registration number, email or course..."
              className={`${controlClass} w-full py-2.5 pl-10 pr-4`}
            />
          </div>

          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className={`${controlClass} px-4 py-2.5`}
          >
            <option value="all">All Courses</option>
            {courses.map((course) => (
              <option key={course.course_id} value={String(course.course_id)}>
                {course.course_code} — {course.course_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex items-center justify-between border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-extrabold text-[#0A1714]">Enrolled Students</h2>
            <p className="mt-1 text-xs font-semibold text-[#5F706A]">
              {loading
                ? 'Loading...'
                : `${filteredStudents.length} course enrolment records`}
            </p>
          </div>
          <div className="rounded-2xl bg-[#DCFCE7] p-2.5 text-[#15803D]">
            <GraduationCap size={20} />
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm font-bold text-[#163029]">
            Loading students...
          </div>
        ) : error ? (
          <div className="py-12 text-center text-sm font-medium text-[#5F706A]">
            Student records could not be loaded.
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={32} className="mx-auto text-[#86EFAC]" />
            <p className="mt-3 font-extrabold text-[#0A1714]">No students found</p>
            <p className="mt-1 text-sm text-[#5F706A]">
              Try changing your search or course filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                  <th className="px-5 py-4">Student</th>
                  <th className="px-5 py-4">Registration No.</th>
                  <th className="px-5 py-4">Course</th>
                  <th className="px-5 py-4">Semester</th>
                  <th className="px-5 py-4">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EFEA] bg-white">
                {filteredStudents.map((student, index) => (
                  <tr
                    key={`${student.student_id}-${student.course_id}-${index}`}
                    className="transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#86EFAC] bg-[#F0FDF4] text-sm font-extrabold text-[#15803D]">
                          {(student.first_name || '?').charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-[#0A1714]">
                          {formatName(student) || 'Unnamed Student'}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-bold text-[#163029]">
                      {getRegistrationNumber(student)}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-extrabold text-[#15803D]">
                        {student.course_code}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#52635D]">
                        {student.course_name}
                      </p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#52635D]">
                      {student.current_semester ?? '—'}
                    </td>
                    <td className="px-5 py-4">
                      {student.email ? (
                        <a
                          href={`mailto:${student.email}`}
                          className="inline-flex items-center gap-2 font-semibold text-[#15803D] transition hover:text-[#16A34A] hover:underline"
                        >
                          <Mail size={14} className="text-[#16A34A]" />
                          {student.email}
                        </a>
                      ) : (
                        '—'
                      )}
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