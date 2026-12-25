import { useEffect, useState, useRef, useMemo } from 'react'
import { X, Save, Loader2, AlertCircle, UserPen } from 'lucide-react'
import {
  getStudentById,
  getDepartments,
  getPrograms,
  updateStudent,
} from '../../services/studentservice'

const GENDER_OPTIONS = [
  { label: 'Male', value: 'Male', emoji: '🌿' },
  { label: 'Female', value: 'Female', emoji: '🌸' },
  { label: 'Other', value: 'Other', emoji: '✨' },
]

const inputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20 disabled:cursor-not-allowed disabled:bg-[#EDF2F0] disabled:text-[#8FA39C]'

const labelClass =
  'mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]'

export default function EditStudent({ studentId, onClose, onSuccess }) {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    gender: '',
    admission_date: '',
    program_id: '',
    current_semester: '',
  })

  const [departments, setDepartments] = useState([])
  const [programs, setPrograms] = useState([])
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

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

  const completionPercent = useMemo(() => {
    const tracked = [
      form.first_name.trim(),
      form.last_name.trim(),
      form.email.trim(),
      form.phone.trim(),
      form.gender,
      form.admission_date,
      selectedDepartment,
      form.program_id,
      form.current_semester,
    ]
    const filled = tracked.filter(Boolean).length
    return Math.round((filled / tracked.length) * 100)
  }, [form, selectedDepartment])

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)

        const [student, departmentData, programData] = await Promise.all([
          getStudentById(studentId),
          getDepartments(),
          getPrograms(),
        ])

        setDepartments(departmentData)
        setPrograms(programData)

        const selectedProgram = programData.find(
          (program) => program.program_id === student.program_id
        )

        setSelectedDepartment(
          selectedProgram ? String(selectedProgram.department_id) : ''
        )

        setForm({
          first_name: student.first_name || '',
          last_name: student.last_name || '',
          email: student.email || '',
          phone: student.phone || '',
          gender: student.gender || '',
          admission_date: student.admission_date
            ? String(student.admission_date).slice(0, 10)
            : '',
          program_id: String(student.program_id || ''),
          current_semester: String(student.current_semester || ''),
        })
      } catch (err) {
        setError(
          err.response?.data?.detail ||
            'Unable to load student information.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [studentId])

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleDepartmentChange = (e) => {
    const value = e.target.value

    setSelectedDepartment(value)

    setForm((previous) => ({
      ...previous,
      program_id: '',
      current_semester: '',
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError('')

      await updateStudent(studentId, {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim() || null,
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        gender: form.gender || null,
        admission_date: form.admission_date,
        current_semester: Number(form.current_semester),
        program_id: Number(form.program_id),
      })

      onSuccess()
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to update student information. Please check the entered details.'
      )
    } finally {
      setSaving(false)
    }
  }

  const selectedProgram = programs.find(
    (program) => String(program.program_id) === form.program_id
  )

  const maxSemester = selectedProgram
    ? selectedProgram.duration_years * 2
    : 0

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
                <UserPen size={22} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold tracking-tight text-white">
                    Edit Student
                  </h2>
                  {!loading && (
                    <span className="rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#86EFAC]">
                      {completionPercent}% Complete
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#A7BDB5]">
                  Update student academic and contact information.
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

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm font-medium text-[#15803D]">
            <Loader2 className="animate-spin text-[#16A34A]" size={28} />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            {error && (
              <div
                role="alert"
                className="flex gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>First Name</label>
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                  required
                  maxLength={50}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Last Name</label>
                <input
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                  maxLength={50}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  maxLength={100}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength={15}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Gender</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {GENDER_OPTIONS.map((opt) => {
                    const active = form.gender === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setForm((previous) => ({
                            ...previous,
                            gender: previous.gender === opt.value ? '' : opt.value,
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
                <label className={labelClass}>Admission Date</label>
                <input
                  type="date"
                  name="admission_date"
                  value={form.admission_date}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Department</label>
                <select
                  value={selectedDepartment}
                  onChange={handleDepartmentChange}
                  required
                  className={inputClass}
                >
                  <option value="">Select Department</option>
                  {departments.map((department) => (
                    <option
                      key={department.department_id}
                      value={String(department.department_id)}
                    >
                      {department.department_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Program</label>
                <select
                  name="program_id"
                  value={form.program_id}
                  onChange={handleChange}
                  required
                  disabled={!selectedDepartment}
                  className={inputClass}
                >
                  <option value="">Select Program</option>
                  {programs
                    .filter(
                      (program) =>
                        String(program.department_id) === selectedDepartment
                    )
                    .map((program) => (
                      <option
                        key={program.program_id}
                        value={String(program.program_id)}
                      >
                        {program.program_name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Current Semester</label>
                <select
                  name="current_semester"
                  value={form.current_semester}
                  onChange={handleChange}
                  required
                  disabled={!selectedProgram}
                  className={inputClass}
                >
                  <option value="">Select Semester</option>
                  {Array.from(
                    { length: maxSemester },
                    (_, index) => index + 1
                  ).map((semester) => (
                    <option key={semester} value={String(semester)}>
                      Semester {semester}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-dashed border-[#DCE7E2] pt-5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4] hover:text-[#0A1714]"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving || loading}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(22,163,74,0.35)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Save Changes
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}