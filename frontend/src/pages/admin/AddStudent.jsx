import { useEffect, useState, useRef, useMemo } from 'react'
import {
  X,
  UserPlus,
  Loader2,
  AlertCircle,
  CheckCircle,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react'

import {
  getDepartments,
  getPrograms,
  createStudent,
} from '../../services/studentservice'

const GENDER_OPTIONS = [
  { label: 'Male', value: 'Male', emoji: '🌿' },
  { label: 'Female', value: 'Female', emoji: '🌸' },
  { label: 'Other', value: 'Other', emoji: '✨' },
]

function AddStudent({ onClose, onSuccess }) {
  const [departments, setDepartments] = useState([])
  const [programs, setPrograms] = useState([])

  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [loadingDepartments, setLoadingDepartments] = useState(true)
  const [loadingPrograms, setLoadingPrograms] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState('')
  const [successData, setSuccessData] = useState(null)
  const [copied, setCopied] = useState(false)

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    gender: '',
    admission_date: '',
    current_semester: '1',
    program_id: '',
  })

  // Cursor-tracking spotlight for deep forest-pine header
  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  // Live form completion percentage for playful feedback
  const completionPercent = useMemo(() => {
    const tracked = [
      formData.first_name.trim(),
      formData.last_name.trim(),
      formData.email.trim(),
      formData.phone.trim(),
      formData.gender,
      formData.admission_date,
      selectedDepartment,
      formData.program_id,
      formData.current_semester,
    ]
    const filled = tracked.filter(Boolean).length
    return Math.round((filled / tracked.length) * 100)
  }, [formData, selectedDepartment])

  // Load departments
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const data = await getDepartments()
        setDepartments(data)
      } catch (err) {
        setError('Unable to load departments.')
      } finally {
        setLoadingDepartments(false)
      }
    }

    loadDepartments()
  }, [])

  // Load programs whenever department changes
  useEffect(() => {
    if (!selectedDepartment) {
      setPrograms([])
      return
    }

    const loadPrograms = async () => {
      try {
        setLoadingPrograms(true)
        setPrograms([])

        const data = await getPrograms(selectedDepartment)
        setPrograms(data)
      } catch (err) {
        setError('Unable to load programs.')
      } finally {
        setLoadingPrograms(false)
      }
    }

    loadPrograms()
  }, [selectedDepartment])

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  // Handle department selection
  const handleDepartmentChange = (e) => {
    setSelectedDepartment(e.target.value)

    setFormData((prev) => ({
      ...prev,
      program_id: '',
    }))

    setError('')
  }

  const handleCopyRegNo = () => {
    if (!successData?.registration_number) return
    navigator.clipboard.writeText(successData.registration_number)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  // Submit student registration
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.program_id) {
      setError('Please select a program.')
      return
    }

    const studentData = {
      ...formData,
      last_name: formData.last_name || null,
      phone: formData.phone || null,
      gender: formData.gender || null,
      current_semester: Number(formData.current_semester),
      program_id: Number(formData.program_id),
    }

    try {
      setSubmitting(true)

      const response = await createStudent(studentData)

      setSuccessData(response)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to register student. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20 disabled:cursor-not-allowed disabled:bg-[#EDF2F0] disabled:text-[#8FA39C]'

  const labelClass =
    'mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]'

  // Success screen
  if (successData) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
        <div className="w-full max-w-md rounded-3xl border border-[#CBE6D8] bg-white p-8 text-center shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white shadow-lg shadow-[#22C55E]/35">
            <CheckCircle size={34} />
          </div>

          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#15803D]">
            <Sparkles size={11} />
            Enrollment Complete
          </div>

          <h2 className="text-xl font-extrabold text-[#0A1714]">
            Student Registered!
          </h2>

          <p className="mt-2 text-sm text-[#52635D]">
            The student has been successfully added to the campus database.
          </p>

          <div className="mt-6 rounded-2xl border-2 border-[#86EFAC] bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7]/50 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
              Generated Registration Number
            </p>

            <p className="mt-2 text-2xl font-extrabold tracking-wide text-[#0A1714]">
              {successData.registration_number}
            </p>

            <button
              type="button"
              onClick={handleCopyRegNo}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#86EFAC] bg-white px-3.5 py-1.5 text-xs font-bold text-[#15803D] shadow-2xs transition-all hover:-translate-y-0.5 hover:bg-[#F0FDF4] active:scale-95"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-[#16A34A]" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy size={14} />
                  Copy roll number
                </>
              )}
            </button>
          </div>

          <div className="mt-5 space-y-1.5 rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4 text-left text-sm text-[#52635D]">
            <p>
              <span className="font-bold text-[#163029]">Student:</span>{' '}
              {successData.student.first_name}{' '}
              {successData.student.last_name || ''}
            </p>
            <p>
              <span className="font-bold text-[#163029]">Student ID:</span>{' '}
              {successData.student.student_id}
            </p>
            <p>
              <span className="font-bold text-[#163029]">Email:</span>{' '}
              {successData.student.email}
            </p>
          </div>

          <button
            type="button"
            onClick={onSuccess}
            className="mt-6 w-full rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(22,163,74,0.35)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
          >
            Done
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
        {/* Deep Forest Pine Header */}
        <div
          ref={headerRef}
          onMouseMove={handleHeaderMouseMove}
          onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
          className="sticky top-0 z-10 overflow-hidden border-b border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] px-6 py-5 text-white"
        >
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(360px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4ADE80] via-[#22C55E] to-[#16A34A] text-white shadow-lg shadow-[#22C55E]/35 transition-transform duration-300 hover:rotate-6 hover:scale-105">
                <UserPlus size={22} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold tracking-tight text-white">
                    Register New Student
                  </h2>
                  <span className="rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#86EFAC]">
                    {completionPercent}% Ready
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#A7BDB5]">
                  Enter the student's academic and personal details.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-xl p-2 text-[#A7BDB5] transition-all hover:rotate-90 hover:bg-white/10 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
              {error}
            </div>
          )}

          {/* Personal Information */}
          <section>
            <h3 className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
              Personal Information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>First Name *</label>
                <input
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter first name"
                  maxLength={50}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Last Name</label>
                <input
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter last name"
                  maxLength={50}
                />
              </div>

              <div>
                <label className={labelClass}>Email Address *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="student@campus.edu"
                  maxLength={100}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter phone number"
                  maxLength={15}
                />
              </div>

              <div>
                <label className={labelClass}>Gender</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {GENDER_OPTIONS.map((opt) => {
                    const active = formData.gender === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            gender: prev.gender === opt.value ? '' : opt.value,
                          }))
                        }
                        className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-bold transition-all active:scale-95 ${
                          active
                            ? 'border-[#16A34A] bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-xs'
                            : 'border-[#CBE6D8] bg-[#F8FBF9] text-[#52635D] hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]'
                        }`}
                      >
                        <span>{opt.emoji}</span>
                        <span>{opt.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className={labelClass}>Admission Date *</label>
                <input
                  type="date"
                  name="admission_date"
                  value={formData.admission_date}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>
            </div>
          </section>

          <div className="border-t border-dashed border-[#DCE7E2]" />

          {/* Academic Information */}
          <section>
            <h3 className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
              Academic Information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Department *</label>

                <select
                  value={selectedDepartment}
                  onChange={handleDepartmentChange}
                  className={inputClass}
                  required
                  disabled={loadingDepartments}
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
                <label className={labelClass}>Program *</label>

                <select
                  name="program_id"
                  value={formData.program_id}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  disabled={!selectedDepartment || loadingPrograms}
                >
                  <option value="">
                    {loadingPrograms
                      ? 'Loading programs...'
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

              <div>
                <label className={labelClass}>Current Semester *</label>

                <input
                  type="number"
                  name="current_semester"
                  value={formData.current_semester}
                  onChange={handleChange}
                  className={inputClass}
                  min="1"
                  step="1"
                  required
                />
              </div>
            </div>

            <p className="mt-4 rounded-2xl border border-[#86EFAC] bg-gradient-to-r from-[#F0FDF4] to-[#ECFCCB]/60 p-3.5 text-xs font-medium leading-5 text-[#14532D]">
              The student's registration number will be generated
              automatically based on the admission year, department,
              and selected program.
            </p>
          </section>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-dashed border-[#DCE7E2] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-[#CBE6D8] bg-white px-5 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4] hover:text-[#0A1714]"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || loadingDepartments || loadingPrograms}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(22,163,74,0.35)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Registering...
                </>
              ) : (
                <>
                  <UserPlus size={17} />
                  Register Student
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddStudent