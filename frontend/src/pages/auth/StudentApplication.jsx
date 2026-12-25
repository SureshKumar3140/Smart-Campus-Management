import { useEffect, useState, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  GraduationCap,
  User,
  Mail,
  Phone,
  BookOpen,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Smile,
} from 'lucide-react'

const API = axios.create({
  baseURL: 'http://localhost:8000',
})

const GENDER_OPTIONS = [
  { label: 'Male', value: 'Male', emoji: '🌿' },
  { label: 'Female', value: 'Female', emoji: '🌸' },
  { label: 'Other', value: 'Other', emoji: '✨' },
]

function StudentApplication() {
  const [departments, setDepartments] = useState([])
  const [programs, setPrograms] = useState([])

  const [loadingDepartments, setLoadingDepartments] = useState(true)
  const [loadingPrograms, setLoadingPrograms] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    gender: '',
    department_id: '',
    program_id: '',
  })

  // Cursor-tracking spotlight for forest-pine header
  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 25, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  // Live form completion percentage for playful feedback
  const completionPercent = useMemo(() => {
    const trackedFields = [
      form.first_name.trim(),
      form.last_name.trim(),
      form.email.trim(),
      form.phone.trim(),
      form.gender,
      form.department_id,
      form.program_id,
    ]
    const filled = trackedFields.filter(Boolean).length
    return Math.round((filled / trackedFields.length) * 100)
  }, [form])

  // Load departments
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const response = await API.get('/students/departments')
        setDepartments(response.data)
      } catch (err) {
        console.error('Department loading error:', err)
        setError('Unable to load departments. Please refresh the page.')
      } finally {
        setLoadingDepartments(false)
      }
    }

    loadDepartments()
  }, [])

  // Load programs when department changes
  useEffect(() => {
    let cancelled = false

    const loadPrograms = async () => {
      if (!form.department_id) {
        setPrograms([])
        setLoadingPrograms(false)
        return
      }

      try {
        setLoadingPrograms(true)
        setPrograms([])

        const response = await API.get('/students/programs', {
          params: {
            department_id: Number(form.department_id),
          },
        })

        if (!cancelled) {
          setPrograms(response.data)
        }
      } catch (err) {
        console.error('Program loading error:', err)

        if (!cancelled) {
          setPrograms([])
          setError(
            err.response?.data?.detail ||
            'Unable to load programs. Please try again.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoadingPrograms(false)
        }
      }
    }

    loadPrograms()

    return () => {
      cancelled = true
    }
  }, [form.department_id])

  // Handle form fields
  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'department_id' ? { program_id: '' } : {}),
    }))

    setError('')
  }

  // Submit application
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.department_id || !form.program_id) {
      setError('Please select your department and program.')
      return
    }

    try {
      setSubmitting(true)

      const payload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim() || null,
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        gender: form.gender || null,
        department_id: Number(form.department_id),
        program_id: Number(form.program_id),
      }

      const response = await API.post('/applications/', payload)

      setSuccess(response.data)

      setForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        gender: '',
        department_id: '',
        program_id: '',
      })

      setPrograms([])
    } catch (err) {
      console.error('Application submission error:', err)

      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to submit your application. Please check your details and try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // Application success screen
  if (success) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-[#F2F6F4] px-4 py-10">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#D1FAE5]/75 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-36 -right-24 h-96 w-96 rounded-full bg-[#BBF7D0]/60 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-xl rounded-3xl border border-[#CBE6D8] bg-white p-8 text-center shadow-[0_24px_64px_-16px_rgba(10,23,20,0.16)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white shadow-lg shadow-[#22C55E]/35">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
            <Sparkles size={13} />
            Admission Received
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-[#0A1714]">
            Application Submitted!
          </h1>

          <p className="mt-2.5 text-sm text-[#52635D]">
            Your admission application has been submitted successfully.
          </p>

          <div className="mt-6 rounded-2xl border border-[#E2EBE7] bg-gradient-to-br from-[#F8FBF9] to-[#F0FDF4]/60 p-5 text-left">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#697D76]">
              Application ID
            </p>

            <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
              #{success.application_id}
            </p>

            <div className="my-4 h-px bg-[#E2EBE7]" />

            <p className="text-xs font-semibold uppercase tracking-wider text-[#697D76]">
              Application Status
            </p>

            <p className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-sm font-bold text-[#B45309]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#F59E0B]" />
              {success.status}
            </p>
          </div>

          <p className="mt-6 text-sm leading-6 text-[#52635D]">
            Your application is awaiting administrator review.
            If approved, your student account and login credentials
            will be generated by the university administrator.
          </p>

          <Link
            to="/login"
            className="group mt-7 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-7 py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(22,163,74,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
          >
            <span>Go to Login</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F2F6F4] px-4 py-8 sm:py-12">
      {/* Subtle Ambient Background Orbs */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#D1FAE5]/75 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-36 -right-24 h-96 w-96 rounded-full bg-[#BBF7D0]/60 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            to="/login"
            className="group inline-flex items-center gap-2 rounded-xl border border-[#DCE7E2] bg-white px-3.5 py-2 text-xs font-bold text-[#163029] shadow-2xs transition-all hover:-translate-x-0.5 hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]"
          >
            <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
            Back to Login
          </Link>

          {/* Live Completion Pill */}
          <div className="flex items-center gap-2.5 rounded-full border border-[#BBF7D0] bg-white px-3.5 py-1.5 shadow-2xs">
            <span className="text-[11px] font-bold text-[#15803D]">
              {completionPercent}% Filled
            </span>
            <div className="h-2 w-20 overflow-hidden rounded-full bg-[#E7EFEA]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4ADE80] via-[#22C55E] to-[#16A34A] transition-all duration-500"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-white bg-white shadow-[0_24px_64px_-16px_rgba(10,23,20,0.16)]">
          {/* Deep Forest Pine Hero Header matching Login & Dashboard */}
          <div
            ref={headerRef}
            onMouseMove={handleHeaderMouseMove}
            onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
            className="relative overflow-hidden bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] px-6 py-8 text-white sm:px-9"
          >
            {/* Cursor-Tracking Multi-Hue Glow */}
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
              style={{
                opacity: spotlight.active ? 1 : 0,
                background: `radial-gradient(400px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
              }}
            />
            <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />

            <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4ADE80] via-[#22C55E] to-[#16A34A] text-white shadow-lg shadow-[#22C55E]/35 transition-transform duration-300 hover:rotate-6 hover:scale-105">
                  <GraduationCap size={28} strokeWidth={2} />
                </div>

                <div>
                  <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
                    <Sparkles size={11} className="animate-pulse" />
                    Admissions Open
                  </div>

                  <h1 className="text-2xl font-extrabold tracking-tight text-white">
                    Student Application
                  </h1>

                  <p className="mt-0.5 text-xs font-medium tracking-wider text-[#94A8A1]">
                    Smart Campus Management System
                  </p>
                </div>
              </div>

              <div className="hidden h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[#86EFAC] sm:flex">
                <Smile size={22} />
              </div>
            </div>

            <p className="relative z-10 mt-5 text-sm leading-6 text-[#A7BDB5]">
              Complete the form below to apply for admission. Your application
              will be reviewed by the university administrator.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-7 p-6 sm:p-9">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                <AlertCircle size={19} className="mt-0.5 shrink-0 text-red-500" />
                <p className="font-medium">{error}</p>
              </div>
            )}

            {/* Personal Information */}
            <section>
              <div className="mb-5 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#86EFAC] bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7] text-[#15803D]">
                  <User size={18} strokeWidth={2.2} />
                </span>
                <h2 className="text-lg font-bold text-[#0A1714]">
                  Personal Information
                </h2>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    First Name *
                  </label>

                  <input
                    type="text"
                    name="first_name"
                    value={form.first_name}
                    onChange={handleChange}
                    required
                    maxLength={50}
                    placeholder="Enter first name"
                    className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-4 py-3 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Last Name
                  </label>

                  <input
                    type="text"
                    name="last_name"
                    value={form.last_name}
                    onChange={handleChange}
                    maxLength={50}
                    placeholder="Enter last name"
                    className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-4 py-3 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Email Address *
                  </label>

                  <div className="group relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-3.5 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
                      size={18}
                    />

                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      required
                      placeholder="example@email.com"
                      className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-3 pl-10 pr-4 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Phone Number
                  </label>

                  <div className="group relative">
                    <Phone
                      className="pointer-events-none absolute left-3.5 top-3.5 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
                      size={18}
                    />

                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      maxLength={15}
                      placeholder="Enter phone number"
                      className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-3 pl-10 pr-4 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Gender
                  </label>

                  {/* Interactive Gender Choice Pills + Accessible Sync */}
                  <div className="grid grid-cols-3 gap-2.5 sm:max-w-md">
                    {GENDER_OPTIONS.map((opt) => {
                      const active = form.gender === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setForm((prev) => ({
                              ...prev,
                              gender: prev.gender === opt.value ? '' : opt.value,
                            }))
                            setError('')
                          }}
                          className={`flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-bold transition-all duration-200 active:scale-95 ${
                            active
                              ? '-translate-y-0.5 border-[#16A34A] bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.3)]'
                              : 'border-[#CBE6D8] bg-[#F8FBF9] text-[#52635D] hover:-translate-y-0.5 hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]'
                          }`}
                        >
                          <span>{opt.emoji}</span>
                          <span>{opt.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </section>

            <div className="border-t border-dashed border-[#DCE7E2]" />

            {/* Academic Information */}
            <section>
              <div className="mb-5 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#5EEAD4] bg-gradient-to-br from-[#F0FDFA] to-[#CCFBF1] text-[#0F766E]">
                  <BookOpen size={18} strokeWidth={2.2} />
                </span>
                <h2 className="text-lg font-bold text-[#0A1714]">
                  Academic Information
                </h2>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Department *
                  </label>

                  <select
                    name="department_id"
                    value={form.department_id}
                    onChange={handleChange}
                    required
                    disabled={loadingDepartments}
                    className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-4 py-3 text-sm font-medium text-[#0A1714] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20 disabled:cursor-not-allowed disabled:bg-[#EDF2F0] disabled:text-[#8FA39C]"
                  >
                    <option value="">
                      {loadingDepartments
                        ? 'Loading departments...'
                        : 'Select department'}
                    </option>

                    {departments.map((department) => (
                      <option
                        key={department.department_id}
                        value={department.department_id}
                      >
                        {department.department_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                    Program *
                  </label>

                  <select
                    name="program_id"
                    value={form.program_id}
                    onChange={handleChange}
                    required
                    disabled={
                      !form.department_id ||
                      loadingPrograms ||
                      programs.length === 0
                    }
                    className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-4 py-3 text-sm font-medium text-[#0A1714] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20 disabled:cursor-not-allowed disabled:bg-[#EDF2F0] disabled:text-[#8FA39C]"
                  >
                    <option value="">
                      {loadingPrograms
                        ? 'Loading programs...'
                        : !form.department_id
                          ? 'Select department first'
                          : programs.length === 0
                            ? 'No programs available'
                            : 'Select program'}
                    </option>

                    {programs.map((program) => (
                      <option
                        key={program.program_id}
                        value={program.program_id}
                      >
                        {program.program_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <div className="border-t border-dashed border-[#DCE7E2]" />

            <div className="rounded-2xl border border-[#86EFAC] bg-gradient-to-r from-[#F0FDF4] via-[#ECFCCB]/60 to-[#F0FDFA] p-4 text-sm leading-6 text-[#14532D]">
              By submitting this application, you confirm that the information
              provided is accurate. Your student account will be created only
              after administrator approval.
            </div>

            <button
              type="submit"
              disabled={
                submitting ||
                loadingDepartments ||
                loadingPrograms ||
                !form.department_id ||
                !form.program_id
              }
              className="w-full rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-3.5 text-sm font-bold text-white shadow-[0_10px_26px_rgba(22,163,74,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] hover:shadow-[0_14px_32px_rgba(34,197,94,0.48)] active:translate-y-0 focus:outline-none focus:ring-4 focus:ring-[#22C55E]/35 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Submitting Application...'
                : 'Submit Application'}
            </button>

            <p className="text-center text-sm text-[#5F706A]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-bold text-[#16A34A] transition hover:text-[#15803D] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-[#697D76]">
          Smart Campus Management System
        </p>
      </div>
    </div>
  )
}

export default StudentApplication