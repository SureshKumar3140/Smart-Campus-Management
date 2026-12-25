import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  X,
  Building2,
  Users,
  DoorOpen,
  FlaskConical,
  GraduationCap,
  Layers,
  AlertCircle,
  CheckCircle,
  Loader2,
  Sparkles,
} from 'lucide-react'

import {
  getClassrooms,
  getClassroomById,
  getClassroomOptions,
  createClassroom,
  updateClassroom,
  deleteClassroom,
} from '../../services/classroomService'


const emptyForm = {
  room_number: '',
  building_id: '',
  room_type: 'Classroom',
  room_purpose: 'Regular',
  capacity: '',
  floor_number: 0,
}

const roomTypes = ['Classroom', 'Laboratory', 'Seminar Hall']

const roomPurposes = ['Regular', 'Examination', 'Both']


function getErrorMessage(error) {
  const detail = error?.response?.data?.detail

  if (typeof detail === 'string') return detail

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(', ')
  }

  return 'Something went wrong. Please try again.'
}


function StatCard({
  title,
  value,
  icon: Icon,
  description,
  ribbon,
  badgeBg,
  badgeText,
  iconBox,
  hoverBorder,
}) {
  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${hoverBorder}`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${ribbon}`}
      />
      <div className="mt-1 flex items-start justify-between">
        <div>
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeBg} ${badgeText}`}
          >
            {title}
          </span>
          <h3 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#0A1714]">
            {value}
          </h3>
          <p className="mt-1 text-xs text-[#697D76]">{description}</p>
        </div>

        <div
          className={`rounded-2xl p-3.5 shadow-2xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${iconBox}`}
        >
          <Icon size={23} strokeWidth={2} />
        </div>
      </div>
    </div>
  )
}


const modalInputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20 disabled:cursor-not-allowed disabled:bg-[#EDF2F0] disabled:text-[#5F706A]'


function ClassroomModal({
  mode,
  classroom,
  buildings,
  onClose,
  onSave,
  saving,
}) {
  const isView = mode === 'view'

  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [assignments, setAssignments] = useState(null)
  const [loadingDetails, setLoadingDetails] = useState(false)

  useEffect(() => {
    if (mode === 'create') {
      setForm(emptyForm)
      setError('')
      return
    }

    if (classroom) {
      setForm({
        room_number: classroom.room_number || '',
        building_id: String(classroom.building_id || ''),
        room_type: classroom.room_type || 'Classroom',
        room_purpose: classroom.room_purpose || 'Regular',
        capacity: String(classroom.capacity ?? ''),
        floor_number: classroom.floor_number ?? 0,
      })
    }
  }, [mode, classroom])

  useEffect(() => {
    if (mode !== 'view' || !classroom?.classroom_id) return

    let active = true

    const loadDetails = async () => {
      setLoadingDetails(true)

      try {
        const data = await getClassroomById(classroom.classroom_id)

        if (active) {
          setAssignments(data.assignments || null)

          if (data.classroom) {
            setForm((previous) => ({
              ...previous,
              room_purpose:
                data.classroom.room_purpose || previous.room_purpose,
            }))
          }
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err))
        }
      } finally {
        if (active) {
          setLoadingDetails(false)
        }
      }
    }

    loadDetails()

    return () => {
      active = false
    }
  }, [mode, classroom?.classroom_id])

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!form.room_number.trim()) {
      setError('Please enter a room number.')
      return
    }

    if (!form.building_id) {
      setError('Please select a building.')
      return
    }

    if (!form.capacity || Number(form.capacity) <= 0) {
      setError('Please enter a valid room capacity.')
      return
    }

    if (Number(form.floor_number) < 0) {
      setError('Floor number cannot be negative.')
      return
    }

    try {
      await onSave({
        room_number: form.room_number.trim(),
        building_id: Number(form.building_id),
        room_type: form.room_type,
        room_purpose: form.room_purpose,
        capacity: Number(form.capacity),
        floor_number: Number(form.floor_number),
      })
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const selectedBuilding = buildings.find(
    (building) => String(building.building_id) === String(form.building_id)
  )

  const title =
    mode === 'create'
      ? 'Add Classroom'
      : mode === 'edit'
        ? 'Edit Classroom'
        : 'Classroom Details'

  const purposeDescription = {
    Regular: 'Used for normal academic classes and lectures.',
    Examination: 'Reserved exclusively for examination activities.',
    Both: 'Can be used for regular classes and examinations.',
  }

  const purposeBadge = {
    Regular: 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
    Examination: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
    Both: 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]',
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2EBE7] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4] px-6 py-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#0A1714]">
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#52635D]">
              {isView
                ? 'View classroom information and assignments'
                : 'Enter the classroom information below'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-2 text-[#52635D] transition-all hover:rotate-90 hover:bg-[#DCFCE7] hover:text-[#15803D]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
              Room Number
            </label>
            <input
              name="room_number"
              value={form.room_number}
              onChange={handleChange}
              disabled={isView}
              placeholder="e.g. 101, Lab-02"
              maxLength={30}
              required
              className={modalInputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
              Building
            </label>
            <select
              name="building_id"
              value={form.building_id}
              onChange={handleChange}
              disabled={isView}
              required
              className={modalInputClass}
            >
              <option value="">Select Building</option>
              {buildings.map((building) => (
                <option
                  key={building.building_id}
                  value={building.building_id}
                >
                  {building.building_name} ({building.building_code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                Room Type
              </label>
              <select
                name="room_type"
                value={form.room_type}
                onChange={handleChange}
                disabled={isView}
                className={modalInputClass}
              >
                {roomTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                Capacity
              </label>
              <input
                type="number"
                name="capacity"
                min="1"
                max="1000"
                value={form.capacity}
                onChange={handleChange}
                disabled={isView}
                required
                className={modalInputClass}
              />
            </div>
          </div>

          {/* ROOM PURPOSE */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
              Room Purpose
            </label>

            {isView ? (
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    purposeBadge[form.room_purpose] || purposeBadge.Regular
                  }`}
                >
                  {form.room_purpose}
                </span>
              </div>
            ) : (
              <>
                <select
                  name="room_purpose"
                  value={form.room_purpose}
                  onChange={handleChange}
                  className={modalInputClass}
                >
                  {roomPurposes.map((purpose) => (
                    <option key={purpose} value={purpose}>
                      {purpose}
                    </option>
                  ))}
                </select>

                <p className="mt-1.5 text-xs text-[#5F706A]">
                  {purposeDescription[form.room_purpose]}
                </p>
              </>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
              Floor Number
            </label>
            <input
              type="number"
              name="floor_number"
              min="0"
              max="100"
              value={form.floor_number}
              onChange={handleChange}
              disabled={isView}
              required
              className={modalInputClass}
            />

            {selectedBuilding && (
              <p className="mt-1.5 text-xs text-[#5F706A]">
                Building has {selectedBuilding.number_of_floors} floors.
                Valid floor numbers: 0 to{' '}
                {selectedBuilding.number_of_floors - 1}.
              </p>
            )}
          </div>

          {isView && (
            <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
              <h3 className="mb-3 font-extrabold text-[#0A1714]">
                Classroom Assignments
              </h3>

              {loadingDetails ? (
                <div className="flex items-center gap-2 text-sm text-[#5F706A]">
                  <Loader2 size={16} className="animate-spin text-[#16A34A]" />
                  Loading assignment details...
                </div>
              ) : assignments ? (
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3">
                    <p className="text-xs font-semibold text-[#15803D]">
                      Timetables
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold text-[#0A1714]">
                      {assignments.timetable_assignments}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#99F6E4] bg-[#F0FDFA] p-3">
                    <p className="text-xs font-semibold text-[#0F766E]">
                      Examinations
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold text-[#0A1714]">
                      {assignments.examination_assignments}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#D9F99D] bg-[#F7FEE7] p-3">
                    <p className="text-xs font-semibold text-[#3F6212]">
                      Total
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold text-[#0A1714]">
                      {assignments.total_assignments}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#5F706A]">
                  Assignment information is unavailable.
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-dashed border-[#DCE7E2] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
            >
              Close
            </button>

            {!isView && (
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-60"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {saving
                  ? 'Saving...'
                  : mode === 'create'
                    ? 'Create Classroom'
                    : 'Save Changes'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}


const filterInputClass =
  'rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'


export default function Classrooms() {
  const [classrooms, setClassrooms] = useState([])
  const [buildings, setBuildings] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [purposeFilter, setPurposeFilter] = useState('all')

  const [modalMode, setModalMode] = useState(null)
  const [selectedClassroom, setSelectedClassroom] = useState(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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

  const loadData = async () => {
    setLoading(true)
    setError('')

    try {
      const [classroomData, optionData] = await Promise.all([
        getClassrooms(),
        getClassroomOptions(),
      ])

      setClassrooms(classroomData.classrooms || [])
      setBuildings(optionData.buildings || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredClassrooms = useMemo(() => {
    return classrooms.filter((classroom) => {
      const searchMatch =
        !search ||
        classroom.room_number?.toLowerCase().includes(search.toLowerCase()) ||
        classroom.building_name?.toLowerCase().includes(search.toLowerCase()) ||
        classroom.building_code?.toLowerCase().includes(search.toLowerCase())

      const buildingMatch =
        buildingFilter === 'all' ||
        String(classroom.building_id) === buildingFilter

      const typeMatch =
        typeFilter === 'all' ||
        classroom.room_type === typeFilter

      const purposeMatch =
        purposeFilter === 'all' ||
        classroom.room_purpose === purposeFilter

      return searchMatch && buildingMatch && typeMatch && purposeMatch
    })
  }, [
    classrooms,
    search,
    buildingFilter,
    typeFilter,
    purposeFilter,
  ])

  const statistics = useMemo(() => {
    return {
      total: classrooms.length,
      classrooms: classrooms.filter(
        (item) => item.room_type === 'Classroom'
      ).length,
      laboratories: classrooms.filter(
        (item) => item.room_type === 'Laboratory'
      ).length,
      capacity: classrooms.reduce(
        (total, item) => total + Number(item.capacity || 0),
        0
      ),
    }
  }, [classrooms])

  const openModal = (mode, classroom = null) => {
    setSelectedClassroom(classroom)
    setModalMode(mode)
    setError('')
  }

  const closeModal = () => {
    setModalMode(null)
    setSelectedClassroom(null)
  }

  const handleSave = async (formData) => {
    setSaving(true)

    try {
      if (modalMode === 'create') {
        await createClassroom(formData)
        setSuccess('Classroom created successfully.')
      } else {
        await updateClassroom(
          selectedClassroom.classroom_id,
          formData
        )
        setSuccess('Classroom updated successfully.')
      }

      closeModal()
      await loadData()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (classroom) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete room ${classroom.room_number} in ${classroom.building_name}?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await deleteClassroom(classroom.classroom_id)
      setSuccess('Classroom deleted successfully.')
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const getRoomIcon = (type) => {
    if (type === 'Laboratory') return FlaskConical
    if (type === 'Seminar Hall') return GraduationCap
    return DoorOpen
  }

  const getRoomBadge = (type) => {
    if (type === 'Laboratory') {
      return 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
    }

    if (type === 'Seminar Hall') {
      return 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
    }

    return 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
  }

  const getPurposeBadge = (purpose) => {
    if (purpose === 'Examination') {
      return 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
    }

    if (purpose === 'Both') {
      return 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'
    }

    return 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
  }

  return (
    <div className="space-y-6 pb-8">
      {/* HEADER */}
      <div
        ref={headerRef}
        onMouseMove={handleHeaderMouseMove}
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
              Rooms & Labs
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Classrooms Management
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage classrooms, laboratories and seminar halls across campus.
            </p>
          </div>

          <button
            onClick={() => openModal('create')}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
          >
            <Plus size={18} />
            Add Classroom
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0 text-red-500" />
          <p className="text-sm font-medium">{error}</p>
          <button
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="ml-auto rounded-lg p-0.5 hover:bg-red-100"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 text-[#15803D]">
          <CheckCircle size={18} className="shrink-0 text-[#16A34A]" />
          <p className="text-sm font-bold">{success}</p>
          <button
            onClick={() => setSuccess('')}
            aria-label="Dismiss message"
            className="ml-auto rounded-lg p-0.5 hover:bg-[#DCFCE7]"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Rooms"
          value={statistics.total}
          icon={Building2}
          description="Registered campus spaces"
          ribbon="from-[#22C55E] via-[#4ADE80] to-[#16A34A]"
          badgeBg="bg-[#F0FDF4] border border-[#BBF7D0]"
          badgeText="text-[#15803D]"
          iconBox="bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]"
          hoverBorder="hover:border-[#4ADE80]"
        />

        <StatCard
          title="Classrooms"
          value={statistics.classrooms}
          icon={DoorOpen}
          description="Teaching rooms"
          ribbon="from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]"
          badgeBg="bg-[#F0FDFA] border border-[#99F6E4]"
          badgeText="text-[#0F766E]"
          iconBox="bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]"
          hoverBorder="hover:border-[#2DD4BF]"
        />

        <StatCard
          title="Laboratories"
          value={statistics.laboratories}
          icon={FlaskConical}
          description="Practical learning spaces"
          ribbon="from-[#84CC16] via-[#A3E635] to-[#65A30D]"
          badgeBg="bg-[#F7FEE7] border border-[#D9F99D]"
          badgeText="text-[#3F6212]"
          iconBox="bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]"
          hoverBorder="hover:border-[#A3E635]"
        />

        <StatCard
          title="Total Capacity"
          value={statistics.capacity.toLocaleString()}
          icon={Users}
          description="Combined seating capacity"
          ribbon="from-[#F59E0B] via-[#FBBF24] to-[#D97706]"
          badgeBg="bg-[#FFFBEB] border border-[#FDE68A]"
          badgeText="text-[#B45309]"
          iconBox="bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]"
          hoverBorder="hover:border-[#FBBF24]"
        />
      </div>

      {/* FILTERS */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="group relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search room number or building..."
              className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-2.5 pl-10 pr-4 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
            />
          </div>

          <select
            value={buildingFilter}
            onChange={(event) => setBuildingFilter(event.target.value)}
            className={filterInputClass}
          >
            <option value="all">All Buildings</option>
            {buildings.map((building) => (
              <option
                key={building.building_id}
                value={building.building_id}
              >
                {building.building_name}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className={filterInputClass}
          >
            <option value="all">All Room Types</option>
            {roomTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={purposeFilter}
            onChange={(event) => setPurposeFilter(event.target.value)}
            className={filterInputClass}
          >
            <option value="all">All Purposes</option>
            {roomPurposes.map((purpose) => (
              <option key={purpose} value={purpose}>
                {purpose}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setSearch('')
              setBuildingFilter('all')
              setTypeFilter('all')
              setPurposeFilter('all')
            }}
            className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4] hover:text-[#0A1714]"
          >
            Clear Filters
          </button>

          <button
            onClick={loadData}
            disabled={loading}
            title="Refresh"
            className="flex items-center justify-center rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] p-2.5 text-[#15803D] transition hover:bg-[#DCFCE7] disabled:opacity-50"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* CLASSROOM TABLE */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex items-center justify-between border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 px-5 py-4">
          <div>
            <h2 className="font-extrabold text-[#0A1714]">
              Classroom Directory
            </h2>
            <p className="mt-1 text-xs font-medium text-[#5F706A]">
              Showing {filteredClassrooms.length} of {classrooms.length} rooms
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm font-medium text-[#5F706A]">
            <Loader2 size={22} className="mr-2 animate-spin text-[#16A34A]" />
            Loading classrooms...
          </div>
        ) : filteredClassrooms.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
              <Building2 size={32} />
            </div>
            <h3 className="font-bold text-[#0A1714]">
              No classrooms found
            </h3>
            <p className="mt-1 text-sm text-[#5F706A]">
              Add a classroom or change your search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-5 py-3.5 text-left">Room</th>
                  <th className="px-5 py-3.5 text-left">Building</th>
                  <th className="px-5 py-3.5 text-left">Type</th>
                  <th className="px-5 py-3.5 text-left">Purpose</th>
                  <th className="px-5 py-3.5 text-left">Floor</th>
                  <th className="px-5 py-3.5 text-left">Capacity</th>
                  <th className="px-5 py-3.5 text-left">Assignments</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredClassrooms.map((classroom) => {
                  const RoomIcon = getRoomIcon(classroom.room_type)

                  const assignments =
                    Number(classroom.timetable_assignments || 0) +
                    Number(classroom.examination_assignments || 0)

                  return (
                    <tr
                      key={classroom.classroom_id}
                      className="group transition-colors hover:bg-[#F7FCF9]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-2.5 text-[#15803D] transition-transform duration-200 group-hover:scale-105 group-hover:rotate-3">
                            <RoomIcon size={19} />
                          </div>
                          <div>
                            <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                              {classroom.room_number}
                            </p>
                            <p className="text-xs text-[#697D76]">
                              ID: {classroom.classroom_id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Building2 size={16} className="text-[#16A34A]" />
                          <div>
                            <p className="font-bold text-[#163029]">
                              {classroom.building_name}
                            </p>
                            <p className="text-xs text-[#697D76]">
                              {classroom.building_code}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${getRoomBadge(
                            classroom.room_type
                          )}`}
                        >
                          {classroom.room_type}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${getPurposeBadge(
                            classroom.room_purpose
                          )}`}
                        >
                          {classroom.room_purpose || 'Regular'}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-bold text-[#163029]">
                        <span className="flex items-center gap-1">
                          <Layers size={15} className="text-[#14B8A6]" />
                          {classroom.floor_number}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-bold text-[#163029]">
                        <span className="flex items-center gap-1">
                          <Users size={15} className="text-[#16A34A]" />
                          {classroom.capacity}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            assignments > 0
                              ? 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]'
                              : 'border border-[#E2EBE7] bg-[#F4F8F6] text-[#5F706A]'
                          }`}
                        >
                          {assignments} assigned
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openModal('view', classroom)}
                            title="View"
                            className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            onClick={() => openModal('edit', classroom)}
                            title="Edit"
                            className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => handleDelete(classroom)}
                            title="Delete"
                            className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL */}
      {modalMode && (
        <ClassroomModal
          mode={modalMode}
          classroom={selectedClassroom}
          buildings={buildings}
          onClose={closeModal}
          onSave={handleSave}
          saving={saving}
        />
      )}
    </div>
  )
}