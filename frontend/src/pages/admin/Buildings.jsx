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
  Layers,
  DoorOpen,
  MapPin,
  Package,
  AlertCircle,
  CheckCircle,
  Loader2,
  Sparkles,
} from 'lucide-react'

import {
  getBuildings,
  getBuildingById,
  createBuilding,
  updateBuilding,
  deleteBuilding,
} from '../../services/buildingService'


const emptyForm = {
  building_name: '',
  building_code: '',
  location: '',
  number_of_floors: 1,
}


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


function BuildingModal({
  mode,
  building,
  onClose,
  onSave,
  saving,
}) {
  const isView = mode === 'view'

  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [details, setDetails] = useState(null)
  const [loadingDetails, setLoadingDetails] = useState(false)

  useEffect(() => {
    if (mode === 'create') {
      setForm(emptyForm)
      return
    }

    if (building) {
      setForm({
        building_name: building.building_name || '',
        building_code: building.building_code || '',
        location: building.location || '',
        number_of_floors: building.number_of_floors ?? 1,
      })
    }
  }, [mode, building])

  useEffect(() => {
    if (mode !== 'view' || !building?.building_id) return

    let active = true

    const loadDetails = async () => {
      setLoadingDetails(true)
      setError('')

      try {
        const data = await getBuildingById(building.building_id)

        if (active) {
          setDetails(data)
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
  }, [mode, building?.building_id])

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

    if (form.building_name.trim().length < 2) {
      setError('Building name must contain at least 2 characters.')
      return
    }

    if (form.building_code.trim().length < 2) {
      setError('Building code must contain at least 2 characters.')
      return
    }

    if (
      !Number.isInteger(Number(form.number_of_floors)) ||
      Number(form.number_of_floors) <= 0
    ) {
      setError('Please enter a valid number of floors.')
      return
    }

    try {
      await onSave({
        building_name: form.building_name.trim(),
        building_code: form.building_code.trim().toUpperCase(),
        location: form.location.trim() || null,
        number_of_floors: Number(form.number_of_floors),
      })
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const title =
    mode === 'create'
      ? 'Add Building'
      : mode === 'edit'
        ? 'Edit Building'
        : 'Building Details'

  const dependencies = details?.dependencies
  const classrooms = details?.classrooms || []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2EBE7] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4] px-6 py-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#0A1714]">
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#52635D]">
              {isView
                ? 'Building information and associated campus records'
                : 'Enter the building information below'}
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
              Building Name
            </label>
            <input
              name="building_name"
              value={form.building_name}
              onChange={handleChange}
              disabled={isView}
              placeholder="e.g. Main Academic Block"
              maxLength={100}
              required
              className={modalInputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                Building Code
              </label>
              <input
                name="building_code"
                value={form.building_code}
                onChange={handleChange}
                disabled={isView}
                placeholder="e.g. ACADEMIC-01"
                maxLength={20}
                required
                className={modalInputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                Number of Floors
              </label>
              <input
                type="number"
                name="number_of_floors"
                min="1"
                max="200"
                value={form.number_of_floors}
                onChange={handleChange}
                disabled={isView}
                required
                className={modalInputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]">
              Location
            </label>
            <textarea
              name="location"
              value={form.location}
              onChange={handleChange}
              disabled={isView}
              placeholder="Enter campus location or address"
              rows={2}
              maxLength={255}
              className={`${modalInputClass} resize-none`}
            />
          </div>

          {isView && (
            <>
              <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                <h3 className="mb-3 font-extrabold text-[#0A1714]">
                  Building Dependencies
                </h3>

                {loadingDetails ? (
                  <div className="flex items-center gap-2 text-sm text-[#5F706A]">
                    <Loader2 size={16} className="animate-spin text-[#16A34A]" />
                    Loading building details...
                  </div>
                ) : dependencies ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3">
                      <p className="text-xs font-semibold text-[#15803D]">
                        Classrooms
                      </p>
                      <p className="mt-0.5 text-xl font-extrabold text-[#0A1714]">
                        {dependencies.classrooms}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#99F6E4] bg-[#F0FDFA] p-3">
                      <p className="text-xs font-semibold text-[#0F766E]">
                        Locations
                      </p>
                      <p className="mt-0.5 text-xl font-extrabold text-[#0A1714]">
                        {dependencies.campus_locations}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
                      <p className="text-xs font-semibold text-[#B45309]">
                        Resources
                      </p>
                      <p className="mt-0.5 text-xl font-extrabold text-[#0A1714]">
                        {dependencies.resources}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#D9F99D] bg-[#F7FEE7] p-3">
                      <p className="text-xs font-semibold text-[#3F6212]">
                        Total
                      </p>
                      <p className="mt-0.5 text-xl font-extrabold text-[#0A1714]">
                        {dependencies.total}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#5F706A]">
                    Dependency information is unavailable.
                  </p>
                )}
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E2EBE7]">
                <div className="border-b border-[#E2EBE7] bg-gradient-to-r from-[#F0FDF4] to-[#F0FDFA] px-4 py-3">
                  <h3 className="font-extrabold text-[#0A1714]">
                    Classrooms in this Building
                  </h3>
                </div>

                {loadingDetails ? (
                  <div className="p-4 text-sm text-[#5F706A]">
                    Loading classrooms...
                  </div>
                ) : classrooms.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F8FBF9] text-[11px] font-bold uppercase tracking-wider text-[#52635D]">
                        <tr>
                          <th className="px-4 py-3 text-left">Room</th>
                          <th className="px-4 py-3 text-left">Type</th>
                          <th className="px-4 py-3 text-left">Floor</th>
                          <th className="px-4 py-3 text-left">Capacity</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#E7EFEA] bg-white">
                        {classrooms.map((room) => (
                          <tr key={room.classroom_id} className="hover:bg-[#F7FCF9]">
                            <td className="px-4 py-3 font-bold text-[#0A1714]">
                              {room.room_number}
                            </td>
                            <td className="px-4 py-3 text-[#52635D]">
                              {room.room_type}
                            </td>
                            <td className="px-4 py-3 text-[#52635D]">
                              {room.floor_number}
                            </td>
                            <td className="px-4 py-3 font-semibold text-[#15803D]">
                              {room.capacity}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="bg-white p-4 text-sm text-[#5F706A]">
                    No classrooms have been added to this building.
                  </p>
                )}
              </div>
            </>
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
                    ? 'Create Building'
                    : 'Save Changes'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}


export default function Buildings() {
  const [buildings, setBuildings] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [modalMode, setModalMode] = useState(null)
  const [selectedBuilding, setSelectedBuilding] = useState(null)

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
      const data = await getBuildings()
      setBuildings(data.buildings || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredBuildings = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return buildings

    return buildings.filter((building) =>
      building.building_name?.toLowerCase().includes(term) ||
      building.building_code?.toLowerCase().includes(term) ||
      building.location?.toLowerCase().includes(term)
    )
  }, [buildings, search])

  const statistics = useMemo(() => ({
    total: buildings.length,
    floors: buildings.reduce(
      (sum, building) => sum + Number(building.number_of_floors || 0),
      0
    ),
    classrooms: buildings.reduce(
      (sum, building) => sum + Number(building.total_classrooms || 0),
      0
    ),
    resources: buildings.reduce(
      (sum, building) => sum + Number(building.total_resources || 0),
      0
    ),
  }), [buildings])

  const openModal = (mode, building = null) => {
    setSelectedBuilding(building)
    setModalMode(mode)
    setError('')
  }

  const closeModal = () => {
    setModalMode(null)
    setSelectedBuilding(null)
  }

  const handleSave = async (formData) => {
    setSaving(true)

    try {
      if (modalMode === 'create') {
        await createBuilding(formData)
        setSuccess('Building created successfully.')
      } else {
        await updateBuilding(selectedBuilding.building_id, formData)
        setSuccess('Building updated successfully.')
      }

      closeModal()
      await loadData()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (building) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${building.building_name}"?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await deleteBuilding(building.building_id)
      setSuccess('Building deleted successfully.')
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err))
    }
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
              Campus Infrastructure
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Buildings Management
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage campus buildings, locations and floor information.
            </p>
          </div>

          <button
            onClick={() => openModal('create')}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
          >
            <Plus size={18} />
            Add Building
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
          title="Total Buildings"
          value={statistics.total}
          icon={Building2}
          description="Registered campus buildings"
          ribbon="from-[#22C55E] via-[#4ADE80] to-[#16A34A]"
          badgeBg="bg-[#F0FDF4] border border-[#BBF7D0]"
          badgeText="text-[#15803D]"
          iconBox="bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]"
          hoverBorder="hover:border-[#4ADE80]"
        />

        <StatCard
          title="Total Floors"
          value={statistics.floors}
          icon={Layers}
          description="Combined building floors"
          ribbon="from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]"
          badgeBg="bg-[#F0FDFA] border border-[#99F6E4]"
          badgeText="text-[#0F766E]"
          iconBox="bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]"
          hoverBorder="hover:border-[#2DD4BF]"
        />

        <StatCard
          title="Classrooms"
          value={statistics.classrooms}
          icon={DoorOpen}
          description="Rooms across all buildings"
          ribbon="from-[#84CC16] via-[#A3E635] to-[#65A30D]"
          badgeBg="bg-[#F7FEE7] border border-[#D9F99D]"
          badgeText="text-[#3F6212]"
          iconBox="bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]"
          hoverBorder="hover:border-[#A3E635]"
        />

        <StatCard
          title="Resources"
          value={statistics.resources}
          icon={Package}
          description="Resources assigned to buildings"
          ribbon="from-[#F59E0B] via-[#FBBF24] to-[#D97706]"
          badgeBg="bg-[#FFFBEB] border border-[#FDE68A]"
          badgeText="text-[#B45309]"
          iconBox="bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]"
          hoverBorder="hover:border-[#FBBF24]"
        />
      </div>

      {/* SEARCH */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-4 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="group relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search building name, code or location..."
              className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-2.5 pl-10 pr-4 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
            />
          </div>

          <button
            onClick={() => setSearch('')}
            className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4] hover:text-[#0A1714]"
          >
            Clear Search
          </button>

          <button
            onClick={loadData}
            disabled={loading}
            title="Refresh"
            className="flex items-center justify-center rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] p-2.5 text-[#15803D] transition hover:bg-[#DCFCE7] disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={loading ? 'animate-spin' : ''}
            />
          </button>
        </div>
      </div>

      {/* BUILDINGS TABLE */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 px-5 py-4">
          <h2 className="font-extrabold text-[#0A1714]">
            Campus Building Directory
          </h2>
          <p className="mt-1 text-xs font-medium text-[#5F706A]">
            Showing {filteredBuildings.length} of {buildings.length} buildings
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm font-medium text-[#5F706A]">
            <Loader2 size={22} className="mr-2 animate-spin text-[#16A34A]" />
            Loading buildings...
          </div>
        ) : filteredBuildings.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
              <Building2 size={32} />
            </div>
            <h3 className="font-bold text-[#0A1714]">
              No buildings found
            </h3>
            <p className="mt-1 text-sm text-[#5F706A]">
              Add a building or change your search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-5 py-3.5 text-left">Building</th>
                  <th className="px-5 py-3.5 text-left">Location</th>
                  <th className="px-5 py-3.5 text-left">Floors</th>
                  <th className="px-5 py-3.5 text-left">Classrooms</th>
                  <th className="px-5 py-3.5 text-left">Resources</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredBuildings.map((building) => (
                  <tr
                    key={building.building_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-2.5 text-[#15803D] transition-transform duration-200 group-hover:scale-105 group-hover:rotate-3">
                          <Building2 size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                            {building.building_name}
                          </p>
                          <p className="text-xs text-[#697D76]">
                            {building.building_code} · ID: {building.building_id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-[#52635D]">
                      <span className="flex items-center gap-1.5">
                        <MapPin size={15} className="shrink-0 text-[#16A34A]" />
                        {building.location || 'Not specified'}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="flex items-center gap-1.5 font-bold text-[#163029]">
                        <Layers size={15} className="text-[#14B8A6]" />
                        {building.number_of_floors}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-bold text-[#163029]">
                      {building.total_classrooms || 0}
                    </td>

                    <td className="px-5 py-4 font-bold text-[#163029]">
                      {building.total_resources || 0}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openModal('view', building)}
                          title="View"
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          onClick={() => openModal('edit', building)}
                          title="Edit"
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          onClick={() => handleDelete(building)}
                          title="Delete"
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL */}
      {modalMode && (
        <BuildingModal
          mode={modalMode}
          building={selectedBuilding}
          onClose={closeModal}
          onSave={handleSave}
          saving={saving}
        />
      )}
    </div>
  )
}