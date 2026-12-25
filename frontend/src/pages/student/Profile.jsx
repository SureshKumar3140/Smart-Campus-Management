import { useEffect, useRef, useState } from 'react'

import {
  UserRound,
  GraduationCap,
  Mail,
  Phone,
  CalendarDays,
  Hash,
  Building2,
  BookOpen,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

import {
  getStudentById,
  getDepartments,
  getPrograms,
} from '../../services/studentservice'

import { useAuth } from '../../context/AuthContext'

function Profile() {
  const { user } = useAuth()
  const studentId = user?.student_id

  const [student, setStudent] = useState(null)
  const [departmentName, setDepartmentName] = useState('—')
  const [programName, setProgramName] = useState('—')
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
    const loadProfile = async () => {
      if (!studentId) {
        setError('Your account is not linked to a student record.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')

        const [studentData, departments, programs] = await Promise.all([
          getStudentById(studentId),
          getDepartments(),
          getPrograms(),
        ])

        const studentRecord = studentData.student || studentData

        setStudent(studentRecord)

        const program = programs.find(
          (item) =>
            Number(item.program_id) === Number(studentRecord.program_id)
        )

        if (program) {
          setProgramName(
            program.program_name ||
              program.name ||
              program.program_code ||
              '—'
          )

          const department = departments.find(
            (item) =>
              Number(item.department_id) === Number(program.department_id)
          )

          setDepartmentName(
            department?.department_name ||
              department?.name ||
              '—'
          )
        } else {
          setProgramName(studentRecord.program_name || '—')
          setDepartmentName(studentRecord.department_name || '—')
        }
      } catch (err) {
        console.error('Profile loading error:', err)

        setError(
          err.response?.data?.detail ||
            'Unable to load your profile. Please check the backend connection.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [studentId])

  const formatDate = (date) => {
    if (!date) return '—'

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return '—'

    return parsedDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#CBE6D8] bg-white p-10 text-center shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <p className="text-sm font-bold text-[#163029]">
          Loading your profile...
        </p>
      </div>
    )
  }

  if (error || !student) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <h2 className="font-extrabold text-red-700">
          Unable to load profile
        </h2>

        <p className="mt-2 text-sm font-medium text-red-600">
          {error || 'Student record not found.'}
        </p>
      </div>
    )
  }

  const fullName = `${student.first_name || ''} ${student.last_name || ''}`.trim()

  const personalDetails = [
    { label: 'First Name', value: student.first_name, icon: UserRound },
    { label: 'Last Name', value: student.last_name, icon: UserRound },
    { label: 'Email Address', value: student.email, icon: Mail },
    { label: 'Phone Number', value: student.phone, icon: Phone },
    { label: 'Gender', value: student.gender, icon: UserRound },
    {
      label: 'Admission Date',
      value: formatDate(student.admission_date),
      icon: CalendarDays,
    },
  ]

  const academicDetails = [
    {
      label: 'Registration Number',
      value: student.registration_number,
      icon: Hash,
    },
    { label: 'Department', value: departmentName, icon: Building2 },
    { label: 'Program', value: programName, icon: GraduationCap },
    {
      label: 'Current Semester',
      value: student.current_semester
        ? `Semester ${student.current_semester}`
        : '—',
      icon: BookOpen,
    },
  ]

  const renderDetails = (details) =>
    details.map((item) => {
      const Icon = item.icon

      return (
        <div
          key={item.label}
          className="group flex items-start gap-3.5 rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9]/70 p-3.5 transition-colors hover:border-[#CBE6D8] hover:bg-[#F0FDF4]/60"
        >
          <div className="rounded-xl bg-[#DCFCE7] p-2.5 text-[#15803D] transition-transform duration-200 group-hover:scale-105">
            <Icon size={19} />
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
              {item.label}
            </p>

            <p className="mt-1 break-words text-sm font-bold text-[#0A1714]">
              {item.value || '—'}
            </p>
          </div>
        </div>
      )
    })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#0A1714]">
          My Profile
        </h1>

        <p className="mt-1 text-sm text-[#5F706A]">
          View your personal and academic information.
        </p>
      </div>

      {/* Profile Banner */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div
          ref={heroRef}
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
          className="relative h-36 overflow-hidden border-b border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-6 text-white"
        >
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(380px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.28), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
            }}
          />
          <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-[#22C55E]/20 blur-3xl" />

          <div className="relative z-10 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
            <Sparkles size={12} className="animate-pulse" />
            Student Identity
          </div>
        </div>

        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="relative z-10 flex items-end gap-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border-4 border-white bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D] shadow-[0_10px_24px_-6px_rgba(22,163,74,0.28)]">
                <UserRound size={42} />
              </div>

              <div className="pb-1">
                <h2 className="text-xl font-extrabold text-[#0A1714]">
                  {fullName || 'Student'}
                </h2>

                <p className="mt-1 text-sm font-semibold text-[#5F706A]">
                  {student.registration_number || 'Student Account'}
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 self-start rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] px-3.5 py-2 text-sm font-bold text-[#15803D] sm:self-auto">
              <ShieldCheck size={17} className="text-[#16A34A]" />
              Student Portal
            </div>
          </div>
        </div>
      </div>

      {/* Personal Information */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex items-center gap-3.5 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5">
          <div className="rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] p-2.5 text-[#15803D]">
            <UserRound size={21} />
          </div>

          <div>
            <h2 className="font-extrabold text-[#0A1714]">
              Personal Information
            </h2>

            <p className="mt-0.5 text-xs font-medium text-[#5F706A]">
              Your registered personal details
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {renderDetails(personalDetails)}
        </div>
      </div>

      {/* Academic Information */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex items-center gap-3.5 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 p-5">
          <div className="rounded-2xl bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] p-2.5 text-[#0F766E]">
            <GraduationCap size={22} />
          </div>

          <div>
            <h2 className="font-extrabold text-[#0A1714]">
              Academic Information
            </h2>

            <p className="mt-0.5 text-xs font-medium text-[#5F706A]">
              Your university enrollment details
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          {renderDetails(academicDetails)}
        </div>
      </div>

      {/* Account Information */}
      <div className="flex items-start gap-3.5 rounded-3xl border border-[#BBF7D0] bg-[#F0FDF4] p-5">
        <div className="mt-0.5 shrink-0 rounded-xl bg-[#DCFCE7] p-2 text-[#15803D]">
          <ShieldCheck size={20} />
        </div>

        <div>
          <h3 className="text-sm font-extrabold text-[#0A1714]">
            Profile Information
          </h3>

          <p className="mt-1 text-sm text-[#52635D]">
            These details are retrieved from your registered student
            record. Profile editing will be available through the
            account management system.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Profile