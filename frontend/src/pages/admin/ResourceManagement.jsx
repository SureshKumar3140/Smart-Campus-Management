import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  Package,
  CheckCircle2,
  AlertCircle,
  Wrench,
  X,
  Loader2,
  Sparkles,
} from 'lucide-react'
import resourceService from '../../services/resourceService'

const EMPTY_FORM = {
  resource_name: '',
  resource_type: 'Equipment',
  description: '',
  building_id: '',
  availability_status: 'Available',
}

const STATUS_STYLES = {
  Available: 'border border-[#86EFAC] bg-[#F0FDF4] text-[#15803D]',
  Unavailable: 'border border-red-200 bg-red-50 text-red-700',
  Maintenance: 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
}

const inputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

const labelClass =
  'mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]'

const getErrorMessage = (error) => {
  const detail = error.response?.data?.detail

  return typeof detail === 'string'
    ? detail
    : detail?.message || error.message || 'Something went wrong.'
}

const formatDate = (date) => {
  if (!date) return '-'

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const formatTime = (time) => {
  if (!time) return '-'

  const [hours, minutes] = String(time).split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const SpotlightHeader = ({ children }) => {
  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  return (
    <div
      ref={headerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
      className="relative overflow-hidden border-b border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] text-white"
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: spotlight.active ? 1 : 0,
          background: `radial-gradient(380px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}

const ResourceManagement = () => {
  const [resources, setResources] = useState([])
  const [buildings, setBuildings] = useState([])
  const [resourceTypes, setResourceTypes] = useState([])
  const [statuses, setStatuses] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingResource, setEditingResource] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const [details, setDetails] = useState(null)
  const [loadingDetails, setLoadingDetails] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const heroRef = useRef(null)
  const [heroSpotlight, setHeroSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setHeroSpotlight({ x, y, active: true })
  }

  // ----------------------------------------
  // LOAD DATA
  // ----------------------------------------

  const fetchResources = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await resourceService.getResources()

      setResources(
        Array.isArray(response.data)
          ? response.data
          : response.data?.resources || []
      )
    } catch (err) {
      console.error('Resource loading error:', err)
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const fetchOptions = async () => {
    try {
      const response = await resourceService.getResourceOptions()

      setBuildings(response.data?.buildings || [])
      setResourceTypes(response.data?.resource_types || [])
      setStatuses(response.data?.availability_statuses || [])
    } catch (err) {
      console.error('Resource options error:', err)
      setError(getErrorMessage(err))
    }
  }

  useEffect(() => {
    fetchResources()
    fetchOptions()
  }, [])

  // ----------------------------------------
  // FILTER RESOURCES
  // ----------------------------------------

  const filteredResources = useMemo(() => {
    const term = search.trim().toLowerCase()

    return resources.filter((resource) => {
      const matchesSearch =
        !term ||
        resource.resource_name?.toLowerCase().includes(term) ||
        resource.resource_type?.toLowerCase().includes(term) ||
        resource.building_name?.toLowerCase().includes(term)

      const matchesBuilding =
        !buildingFilter ||
        String(resource.building_id) === buildingFilter

      const matchesType =
        !typeFilter || resource.resource_type === typeFilter

      const matchesStatus =
        !statusFilter ||
        resource.availability_status === statusFilter

      return (
        matchesSearch &&
        matchesBuilding &&
        matchesType &&
        matchesStatus
      )
    })
  }, [
    resources,
    search,
    buildingFilter,
    typeFilter,
    statusFilter,
  ])

  // ----------------------------------------
  // STATISTICS
  // ----------------------------------------

  const stats = useMemo(
    () => ({
      total: resources.length,
      available: resources.filter(
        (r) => r.availability_status === 'Available'
      ).length,
      unavailable: resources.filter(
        (r) => r.availability_status === 'Unavailable'
      ).length,
      maintenance: resources.filter(
        (r) => r.availability_status === 'Maintenance'
      ).length,
    }),
    [resources]
  )

  // ----------------------------------------
  // OPEN ADD / EDIT MODAL
  // ----------------------------------------

  const openAddModal = () => {
    setEditingResource(null)
    setForm(EMPTY_FORM)
    setError('')
    setModalOpen(true)
  }

  const openEditModal = (resource) => {
    setEditingResource(resource)

    setForm({
      resource_name: resource.resource_name || '',
      resource_type: resource.resource_type || 'Equipment',
      description: resource.description || '',
      building_id: resource.building_id
        ? String(resource.building_id)
        : '',
      availability_status:
        resource.availability_status || 'Available',
    })

    setError('')
    setModalOpen(true)
  }

  const closeModal = () => {
    if (saving) return

    setModalOpen(false)
    setEditingResource(null)
    setForm(EMPTY_FORM)
  }

  // ----------------------------------------
  // FORM HANDLING
  // ----------------------------------------

  const handleFormChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!form.resource_name.trim()) {
      setError('Please enter a resource name.')
      return
    }

    if (!form.resource_type) {
      setError('Please select a resource type.')
      return
    }

    const payload = {
      resource_name: form.resource_name.trim(),
      resource_type: form.resource_type,
      description: form.description.trim() || null,
      building_id: form.building_id
        ? Number(form.building_id)
        : null,
      availability_status: form.availability_status,
    }

    setSaving(true)

    try {
      if (editingResource) {
        await resourceService.updateResource(
          editingResource.resource_id,
          payload
        )

        setSuccess('Resource updated successfully.')
      } else {
        await resourceService.createResource(payload)

        setSuccess('Resource created successfully.')
      }

      setModalOpen(false)
      setEditingResource(null)
      setForm(EMPTY_FORM)

      await fetchResources()
    } catch (err) {
      console.error('Resource save error:', err)
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  // ----------------------------------------
  // VIEW DETAILS
  // ----------------------------------------

  const openDetails = async (resourceId) => {
    setDetails(null)
    setLoadingDetails(true)
    setError('')

    try {
      const response = await resourceService.getResourceById(
        resourceId
      )

      setDetails(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoadingDetails(false)
    }
  }

  // ----------------------------------------
  // DELETE RESOURCE
  // ----------------------------------------

  const handleDelete = async (resource) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${resource.resource_name}"?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await resourceService.deleteResource(resource.resource_id)

      setSuccess('Resource deleted successfully.')
      await fetchResources()
    } catch (err) {
      console.error('Resource deletion error:', err)
      setError(getErrorMessage(err))
    }
  }

  // ----------------------------------------
  // STAT CARD
  // ----------------------------------------

  const StatCard = ({
    label,
    value,
    icon: Icon,
    color,
    ribbon,
    hoverBorder,
    badge,
    badgeClass,
  }) => (
    <div
      className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${hoverBorder}`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${ribbon}`}
      />

      <div className="mt-1 flex items-start justify-between">
        <div>
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeClass}`}
          >
            {badge}
          </span>

          <p className="mt-2.5 text-sm font-semibold text-[#52635D]">{label}</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A1714]">
            {value}
          </p>
        </div>

        <div
          className={`rounded-2xl p-3.5 shadow-2xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${color}`}
        >
          <Icon size={22} strokeWidth={2} />
        </div>
      </div>
    </div>
  )

  // ----------------------------------------
  // RENDER
  // ----------------------------------------

  return (
    <div className="space-y-6 p-4 pb-8 md:p-6">
      {/* HEADER */}

      <div
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setHeroSpotlight((s) => ({ ...s, active: false }))}
        className="relative overflow-hidden rounded-3xl border border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-6 text-white shadow-[0_18px_42px_-12px_rgba(10,23,20,0.3)]"
      >
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: heroSpotlight.active ? 1 : 0,
            background: `radial-gradient(400px circle at ${heroSpotlight.x}% ${heroSpotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Equipment & Facilities
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Resource Management
            </h1>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage campus resources, equipment and facilities
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
          >
            <Plus size={18} />
            Add Resource
          </button>
        </div>
      </div>

      {/* ALERTS */}

      {error && !modalOpen && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 text-sm font-semibold text-[#15803D]"
        >
          <CheckCircle2 size={18} className="shrink-0 text-[#16A34A]" />
          <span>{success}</span>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Resources"
          value={stats.total}
          icon={Package}
          color="bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]"
          ribbon="from-[#22C55E] via-[#4ADE80] to-[#16A34A]"
          hoverBorder="hover:border-[#4ADE80]"
          badge="Inventory"
          badgeClass="border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]"
        />

        <StatCard
          label="Available"
          value={stats.available}
          icon={CheckCircle2}
          color="bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]"
          ribbon="from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]"
          hoverBorder="hover:border-[#2DD4BF]"
          badge="Ready"
          badgeClass="border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]"
        />

        <StatCard
          label="Unavailable"
          value={stats.unavailable}
          icon={AlertCircle}
          color="bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]"
          ribbon="from-[#84CC16] via-[#A3E635] to-[#65A30D]"
          hoverBorder="hover:border-[#A3E635]"
          badge="Offline"
          badgeClass="border border-[#D9F99D] bg-[#F7FEE7] text-[#3F6212]"
        />

        <StatCard
          label="Under Maintenance"
          value={stats.maintenance}
          icon={Wrench}
          color="bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] text-[#B45309]"
          ribbon="from-[#F59E0B] via-[#FBBF24] to-[#D97706]"
          hoverBorder="hover:border-[#FBBF24]"
          badge="Servicing"
          badgeClass="border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
        />
      </div>

      {/* FILTERS */}

      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="group relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resources..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={buildingFilter}
            onChange={(e) => setBuildingFilter(e.target.value)}
            className={inputClass}
          >
            <option value="">All Buildings</option>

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
            onChange={(e) => setTypeFilter(e.target.value)}
            className={inputClass}
          >
            <option value="">All Resource Types</option>

            {resourceTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputClass}
          >
            <option value="">All Statuses</option>

            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs font-semibold text-[#5F706A]">
            Showing {filteredResources.length} of {resources.length} resources
          </p>

          <button
            type="button"
            onClick={() => {
              setSearch('')
              setBuildingFilter('')
              setTypeFilter('')
              setStatusFilter('')
            }}
            className="text-xs font-bold text-[#15803D] transition hover:text-[#16A34A] hover:underline"
          >
            Clear filters
          </button>
        </div>
      </div>

      {/* RESOURCE TABLE */}

      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex items-center justify-between border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 px-5 py-4">
          <h2 className="font-extrabold text-[#0A1714]">
            Campus Resources
          </h2>

          <button
            type="button"
            onClick={fetchResources}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-2xl border border-[#CBE6D8] bg-white px-3.5 py-2 text-xs font-bold text-[#163029] transition hover:bg-[#F0FDF4] disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? 'animate-spin text-[#16A34A]' : ''}
            />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm font-medium text-[#5F706A]">
            <Loader2 size={27} className="mx-auto mb-3 animate-spin text-[#16A34A]" />
            Loading resources...
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#86EFAC]">
              <Package size={28} />
            </div>
            <p className="font-bold text-[#0A1714]">
              No resources found
            </p>
            <p className="mt-1 text-sm text-[#5F706A]">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                  <th className="px-5 py-3.5">Resource</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Building</th>
                  <th className="px-5 py-3.5">Bookings</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredResources.map((resource) => (
                  <tr
                    key={resource.resource_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                        {resource.resource_name}
                      </p>

                      <p className="mt-1 text-xs text-[#697D76]">
                        ID: {resource.resource_id}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-medium text-[#52635D]">
                      {resource.resource_type}
                    </td>

                    <td className="px-5 py-4 font-medium text-[#52635D]">
                      {resource.building_name || 'Not assigned'}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-bold text-[#0F766E]">
                        {resource.total_bookings ?? 0}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          STATUS_STYLES[resource.availability_status] ||
                          'border border-[#CBE6D8] bg-[#F2F6F4] text-[#52635D]'
                        }`}
                      >
                        {resource.availability_status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetails(resource.resource_id)}
                          title="View details"
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(resource)}
                          title="Edit resource"
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(resource)}
                          title="Delete resource"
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

      {/* ADD / EDIT MODAL */}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0A1714]/60 p-4 backdrop-blur-xs">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
            <SpotlightHeader>
              <div className="flex items-center justify-between px-6 py-4">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-white">
                    {editingResource ? 'Edit Resource' : 'Add New Resource'}
                  </h2>

                  <p className="mt-0.5 text-xs text-[#A7BDB5]">
                    Enter the resource information below.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close modal"
                  className="rounded-xl p-2 text-[#A7BDB5] transition-all hover:rotate-90 hover:bg-white/10 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
            </SpotlightHeader>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {error && (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label className={labelClass}>Resource Name *</label>

                <input
                  name="resource_name"
                  value={form.resource_name}
                  onChange={handleFormChange}
                  required
                  maxLength={100}
                  placeholder="e.g. Projector 201"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Resource Type *</label>

                  <select
                    name="resource_type"
                    value={form.resource_type}
                    onChange={handleFormChange}
                    required
                    className={inputClass}
                  >
                    {resourceTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}

                    {!resourceTypes.includes(form.resource_type) && (
                      <option value={form.resource_type}>
                        {form.resource_type}
                      </option>
                    )}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Availability Status</label>

                  <select
                    name="availability_status"
                    value={form.availability_status}
                    onChange={handleFormChange}
                    className={inputClass}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>Building</label>

                <select
                  name="building_id"
                  value={form.building_id}
                  onChange={handleFormChange}
                  className={inputClass}
                >
                  <option value="">Not assigned</option>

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

              <div>
                <label className={labelClass}>Description</label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  rows={3}
                  placeholder="Describe this resource..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-dashed border-[#DCE7E2] pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-60"
                >
                  {saving && (
                    <Loader2 size={16} className="animate-spin" />
                  )}

                  {saving
                    ? 'Saving...'
                    : editingResource
                      ? 'Update Resource'
                      : 'Create Resource'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESOURCE DETAILS MODAL */}

      {(loadingDetails || details) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0A1714]/60 p-4 backdrop-blur-xs">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]">
            <SpotlightHeader>
              <div className="flex items-center justify-between px-6 py-4">
                <h2 className="text-lg font-extrabold tracking-tight text-white">
                  Resource Details
                </h2>

                <button
                  type="button"
                  onClick={() => setDetails(null)}
                  aria-label="Close details modal"
                  className="rounded-xl p-2 text-[#A7BDB5] transition-all hover:rotate-90 hover:bg-white/10 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
            </SpotlightHeader>

            {loadingDetails ? (
              <div className="py-16 text-center text-sm font-medium text-[#5F706A]">
                <Loader2 size={27} className="mx-auto mb-3 animate-spin text-[#16A34A]" />
                Loading resource details...
              </div>
            ) : details && (
              <div className="space-y-6 p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                      Resource Name
                    </p>
                    <p className="mt-1 font-bold text-[#0A1714]">
                      {details.resource?.resource_name}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                      Resource Type
                    </p>
                    <p className="mt-1 font-bold text-[#0A1714]">
                      {details.resource?.resource_type}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                      Building
                    </p>
                    <p className="mt-1 font-bold text-[#0A1714]">
                      {details.resource?.building_name || 'Not assigned'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#697D76]">
                      Availability
                    </p>
                    <span
                      className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${
                        STATUS_STYLES[details.resource?.availability_status] ||
                        'border border-[#CBE6D8] bg-[#F2F6F4] text-[#52635D]'
                      }`}
                    >
                      {details.resource?.availability_status}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#163029]">
                    Description
                  </h3>

                  <p className="rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9] p-4 text-sm font-medium text-[#52635D]">
                    {details.resource?.description || 'No description provided.'}
                  </p>
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#163029]">
                      Booking History
                    </h3>

                    <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-bold text-[#0F766E]">
                      {details.bookings?.length || 0} bookings
                    </span>
                  </div>

                  {!details.bookings?.length ? (
                    <p className="rounded-2xl border border-dashed border-[#CBE6D8] bg-[#F8FBF9] p-5 text-center text-sm text-[#5F706A]">
                      No bookings found for this resource.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
                      <table className="w-full min-w-[550px] text-left text-sm">
                        <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                          <tr>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">User</th>
                            <th className="px-4 py-3">Time</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-[#E7EFEA] bg-white">
                          {details.bookings.map((booking) => {
                            const userName = booking.student_first_name
                              ? `${booking.student_first_name} ${booking.student_last_name || ''}`
                              : booking.faculty_first_name
                                ? `${booking.faculty_first_name} ${booking.faculty_last_name || ''}`
                                : 'Unknown user'

                            return (
                              <tr
                                key={booking.booking_id}
                                className="transition-colors hover:bg-[#F7FCF9]"
                              >
                                <td className="px-4 py-3 font-semibold text-[#0A1714]">
                                  {formatDate(booking.booking_date)}
                                </td>

                                <td className="px-4 py-3 font-medium text-[#52635D]">
                                  {userName}
                                </td>

                                <td className="whitespace-nowrap px-4 py-3 font-medium text-[#52635D]">
                                  {formatTime(booking.start_time)} - {formatTime(booking.end_time)}
                                </td>

                                <td className="px-4 py-3">
                                  <span className="rounded-full border border-[#CBE6D8] bg-[#F8FBF9] px-2.5 py-0.5 text-xs font-bold text-[#163029]">
                                    {booking.booking_status}
                                  </span>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="flex justify-end border-t border-dashed border-[#DCE7E2] pt-4">
                  <button
                    type="button"
                    onClick={() => setDetails(null)}
                    className="rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-5 py-2.5 text-sm font-bold text-[#163029] transition hover:bg-[#F0FDF4]"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default ResourceManagement