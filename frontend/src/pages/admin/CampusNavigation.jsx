import { useEffect, useMemo, useState, useRef } from 'react'
import {
  MapPinned,
  MapPin,
  Route,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  X,
  Building2,
  Clock,
  Ruler,
  RefreshCw,
  ArrowRight,
  Navigation,
  Sparkles,
} from 'lucide-react'

import navigationService from '../../services/navigationService'

const emptyLocation = {
  location_name: '',
  building_id: '',
  location_type: '',
  description: '',
}

const emptyRoute = {
  source_location_id: '',
  destination_location_id: '',
  distance_meters: '',
  walking_time_minutes: '',
}

const inputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

const labelClass =
  'mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#163029]'

function Modal({ title, onClose, children, size = 'max-w-xl' }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1714]/60 p-4 backdrop-blur-xs">
      <div
        className={`max-h-[90vh] w-full ${size} overflow-y-auto rounded-3xl border border-[#CBE6D8] bg-white shadow-[0_24px_64px_-12px_rgba(10,23,20,0.35)]`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2EBE7] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4] px-6 py-4">
          <h2 className="text-lg font-extrabold tracking-tight text-[#0A1714]">
            {title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-2 text-[#52635D] transition-all hover:rotate-90 hover:bg-[#DCFCE7] hover:text-[#15803D]"
          >
            <X size={19} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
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
          <p className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0A1714]">
            {value}
          </p>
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

export default function CampusNavigation() {
  const [activeTab, setActiveTab] = useState('locations')

  const [locations, setLocations] = useState([])
  const [routes, setRoutes] = useState([])
  const [buildings, setBuildings] = useState([])
  const [locationTypes, setLocationTypes] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('')

  const [modal, setModal] = useState(null)
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [locationForm, setLocationForm] = useState(emptyLocation)
  const [routeForm, setRouteForm] = useState(emptyRoute)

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

  const fetchData = async () => {
    setLoading(true)
    setError('')

    try {
      const [locationResponse, routeResponse, locationOptions, routeOptions] =
        await Promise.all([
          navigationService.getLocations(),
          navigationService.getRoutes(),
          navigationService.getLocationOptions(),
          navigationService.getRouteOptions(),
        ])

      const locationData = locationResponse.data
      const routeData = routeResponse.data

      setLocations(
        Array.isArray(locationData)
          ? locationData
          : locationData.locations || []
      )

      setRoutes(
        Array.isArray(routeData)
          ? routeData
          : routeData.routes || []
      )

      const options = locationOptions.data || {}
      const routeOptionData = routeOptions.data || {}

      setBuildings(options.buildings || [])
      setLocationTypes(options.location_types || [])

      // Route options may also contain the location list.
      if (routeOptionData.locations?.length) {
        setLocations((current) =>
          current.length ? current : routeOptionData.locations
        )
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load campus navigation data.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const filteredLocations = useMemo(() => {
    return locations.filter((location) => {
      const matchesSearch =
        !search ||
        location.location_name?.toLowerCase().includes(search.toLowerCase()) ||
        location.building_name?.toLowerCase().includes(search.toLowerCase()) ||
        location.location_type?.toLowerCase().includes(search.toLowerCase())

      const matchesType =
        !typeFilter || location.location_type === typeFilter

      const matchesBuilding =
        !buildingFilter ||
        String(location.building_id || '') === buildingFilter

      return matchesSearch && matchesType && matchesBuilding
    })
  }, [locations, search, typeFilter, buildingFilter])

  const filteredRoutes = useMemo(() => {
    return routes.filter((route) => {
      const query = search.toLowerCase()

      return (
        !query ||
        route.source_location_name?.toLowerCase().includes(query) ||
        route.destination_location_name?.toLowerCase().includes(query)
      )
    })
  }, [routes, search])

  const showSuccess = (message) => {
    setSuccess(message)
    setError('')
  }

  const openAddLocation = () => {
    setLocationForm(emptyLocation)
    setModal({ type: 'location-form', mode: 'add' })
    setError('')
  }

  const openEditLocation = (location) => {
    setLocationForm({
      location_name: location.location_name || '',
      building_id: location.building_id ?? '',
      location_type: location.location_type || '',
      description: location.description || '',
    })
    setSelectedLocation(location)
    setModal({ type: 'location-form', mode: 'edit' })
    setError('')
  }

  const openAddRoute = () => {
    setRouteForm(emptyRoute)
    setModal({ type: 'route-form', mode: 'add' })
    setError('')
  }

  const openEditRoute = (route) => {
    setRouteForm({
      source_location_id: route.source_location_id ?? '',
      destination_location_id: route.destination_location_id ?? '',
      distance_meters: route.distance_meters ?? '',
      walking_time_minutes: route.walking_time_minutes ?? '',
    })
    setSelectedLocation(route)
    setModal({ type: 'route-form', mode: 'edit' })
    setError('')
  }

  const openLocationDetails = async (location) => {
    setError('')

    try {
      const response = await navigationService.getLocationById(
        location.location_id
      )

      setSelectedLocation(response.data)
      setModal({ type: 'location-details' })
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load location details.'
      )
    }
  }

  const saveLocation = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      location_name: locationForm.location_name.trim(),
      building_id: locationForm.building_id
        ? Number(locationForm.building_id)
        : null,
      location_type: locationForm.location_type.trim(),
      description: locationForm.description.trim() || null,
    }

    try {
      if (modal.mode === 'edit') {
        await navigationService.updateLocation(
          selectedLocation.location_id,
          payload
        )
        showSuccess('Location updated successfully.')
      } else {
        await navigationService.createLocation(payload)
        showSuccess('Location created successfully.')
      }

      setModal(null)
      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to save location.'
      )
    } finally {
      setSaving(false)
    }
  }

  const saveRoute = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      source_location_id: Number(routeForm.source_location_id),
      destination_location_id: Number(routeForm.destination_location_id),
      distance_meters: Number(routeForm.distance_meters),
      walking_time_minutes:
        routeForm.walking_time_minutes === ''
          ? null
          : Number(routeForm.walking_time_minutes),
    }

    try {
      if (modal.mode === 'edit') {
        await navigationService.updateRoute(
          selectedLocation.route_id,
          payload
        )
        showSuccess('Route updated successfully.')
      } else {
        await navigationService.createRoute(payload)
        showSuccess('Route created successfully.')
      }

      setModal(null)
      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to save route.'
      )
    } finally {
      setSaving(false)
    }
  }

  const deleteLocation = async (location) => {
    const confirmed = window.confirm(
      `Delete "${location.location_name}"? This action cannot be undone.`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await navigationService.deleteLocation(location.location_id)
      showSuccess('Location deleted successfully.')
      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to delete location.'
      )
    }
  }

  const deleteRoute = async (route) => {
    const confirmed = window.confirm(
      `Delete route from "${route.source_location_name}" to "${route.destination_location_name}"?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await navigationService.deleteRoute(route.route_id)
      showSuccess('Route deleted successfully.')
      await fetchData()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to delete route.'
      )
    }
  }

  const tabs = [
    { id: 'locations', label: 'Campus Locations', icon: MapPin },
    { id: 'routes', label: 'Campus Routes', icon: Route },
  ]

  const outgoingRoutes = selectedLocation?.outgoing_routes || []
  const incomingRoutes = selectedLocation?.incoming_routes || []

  return (
    <div className="space-y-6 pb-8">
      {/* Deep Forest Pine Header Banner */}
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
              Wayfinding & Trails
            </div>

            <div className="flex items-center gap-2.5">
              <MapPinned className="text-[#4ADE80]" size={26} />
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
                Campus Navigation
              </h1>
            </div>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage campus locations and walking routes between them.
            </p>
          </div>

          <button
            onClick={fetchData}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:border-[#4ADE80]/50 hover:bg-white/15 active:scale-95"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin text-[#4ADE80]' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          <span>{error}</span>
          <button
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="rounded-lg p-0.5 hover:bg-red-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] px-4 py-3 text-sm font-bold text-[#15803D]">
          <span>{success}</span>
          <button
            onClick={() => setSuccess('')}
            aria-label="Dismiss message"
            className="rounded-lg p-0.5 hover:bg-[#DCFCE7]"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Campus Locations"
          value={locations.length}
          icon={MapPin}
          description="Registered campus places"
          ribbon="from-[#22C55E] via-[#4ADE80] to-[#16A34A]"
          badgeBg="bg-[#F0FDF4] border border-[#BBF7D0]"
          badgeText="text-[#15803D]"
          iconBox="bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]"
          hoverBorder="hover:border-[#4ADE80]"
        />
        <StatCard
          title="Defined Routes"
          value={routes.length}
          icon={Route}
          description="Connections between locations"
          ribbon="from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]"
          badgeBg="bg-[#F0FDFA] border border-[#99F6E4]"
          badgeText="text-[#0F766E]"
          iconBox="bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]"
          hoverBorder="hover:border-[#2DD4BF]"
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E2EBE7] bg-white p-1.5 shadow-2xs sm:w-fit">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              onClick={() => {
                setActiveTab(id)
                setSearch('')
                setError('')
                setSuccess('')
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all duration-200 active:scale-95 ${
                isActive
                  ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.32)]'
                  : 'text-[#52635D] hover:bg-[#F0FDF4] hover:text-[#15803D]'
              }`}
            >
              <Icon size={17} />
              {label}
            </button>
          )
        })}
      </div>

      {/* Search and actions */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row">
        <div className="group relative w-full lg:max-w-md">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === 'locations'
                ? 'Search locations or buildings...'
                : 'Search source or destination...'
            }
            className={`${inputClass} pl-10 pr-9`}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#697D76] hover:bg-[#DCFCE7] hover:text-[#0A1714]"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {activeTab === 'locations' && (
            <>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className={`${inputClass} min-w-36`}
              >
                <option value="">All types</option>
                {locationTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

              <select
                value={buildingFilter}
                onChange={(e) => setBuildingFilter(e.target.value)}
                className={`${inputClass} min-w-40`}
              >
                <option value="">All buildings</option>
                <option value="null">Outside buildings</option>
                {buildings.map((building) => (
                  <option
                    key={building.building_id}
                    value={String(building.building_id)}
                  >
                    {building.building_name}
                  </option>
                ))}
              </select>
            </>
          )}

          <button
            onClick={
              activeTab === 'locations'
                ? openAddLocation
                : openAddRoute
            }
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.35)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
          >
            <Plus size={17} />
            {activeTab === 'locations' ? 'Add Location' : 'Add Route'}
          </button>
        </div>
      </div>

      {/* Main content */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-3xl border border-[#E2EBE7] bg-white p-12 text-center text-sm font-medium text-[#5F706A]">
          <RefreshCw size={18} className="animate-spin text-[#16A34A]" />
          Loading campus navigation data...
        </div>
      ) : activeTab === 'locations' ? (
        <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Building</th>
                  <th className="px-5 py-4">Routes</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredLocations.map((location) => (
                  <tr
                    key={location.location_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-2.5 text-[#15803D] transition-transform duration-200 group-hover:scale-105 group-hover:rotate-3">
                          <MapPin size={18} />
                        </div>
                        <div>
                          <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                            {location.location_name}
                          </p>
                          <p className="mt-0.5 max-w-xs truncate text-xs text-[#697D76]">
                            {location.description || 'No description'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-xs font-bold text-[#0F766E]">
                        {location.location_type}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-medium text-[#52635D]">
                      {location.building_name || 'Outside campus building'}
                    </td>

                    <td className="px-5 py-4 font-bold text-[#163029]">
                      {location.total_routes ?? 0}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          title="View details"
                          onClick={() => openLocationDetails(location)}
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={17} />
                        </button>
                        <button
                          title="Edit location"
                          onClick={() => openEditLocation(location)}
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          title="Delete location"
                          onClick={() => deleteLocation(location)}
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredLocations.length === 0 && (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-5 py-12 text-center text-sm font-medium text-[#5F706A]"
                    >
                      No campus locations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <tr>
                  <th className="px-5 py-4">Source</th>
                  <th className="px-5 py-4">Destination</th>
                  <th className="px-5 py-4">Distance</th>
                  <th className="px-5 py-4">Walking Time</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E7EFEA]">
                {filteredRoutes.map((route) => (
                  <tr
                    key={route.route_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    <td className="px-5 py-4 font-bold text-[#0A1714]">
                      {route.source_location_name}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 font-semibold text-[#163029]">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                          <ArrowRight size={14} />
                        </span>
                        {route.destination_location_name}
                      </div>
                    </td>

                    <td className="px-5 py-4 font-bold text-[#15803D]">
                      {Number(route.distance_meters).toLocaleString()} m
                    </td>

                    <td className="px-5 py-4 font-medium text-[#52635D]">
                      {route.walking_time_minutes != null
                        ? `${route.walking_time_minutes} min`
                        : 'Not specified'}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          title="Edit route"
                          onClick={() => openEditRoute(route)}
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          title="Delete route"
                          onClick={() => deleteRoute(route)}
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredRoutes.length === 0 && (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-5 py-12 text-center text-sm font-medium text-[#5F706A]"
                    >
                      No campus routes found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Location form */}
      {modal?.type === 'location-form' && (
        <Modal
          title={
            modal.mode === 'edit'
              ? 'Edit Campus Location'
              : 'Add Campus Location'
          }
          onClose={() => setModal(null)}
        >
          <form onSubmit={saveLocation} className="space-y-4">
            <div>
              <label className={labelClass}>Location Name *</label>
              <input
                required
                maxLength={100}
                value={locationForm.location_name}
                onChange={(e) =>
                  setLocationForm({
                    ...locationForm,
                    location_name: e.target.value,
                  })
                }
                placeholder="e.g. Main Library"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Location Type *</label>
              <input
                required
                maxLength={50}
                list="location-type-options"
                value={locationForm.location_type}
                onChange={(e) =>
                  setLocationForm({
                    ...locationForm,
                    location_type: e.target.value,
                  })
                }
                placeholder="e.g. Library, Cafeteria, Entrance"
                className={inputClass}
              />
              <datalist id="location-type-options">
                {locationTypes.map((type) => (
                  <option key={type} value={type} />
                ))}
              </datalist>
            </div>

            <div>
              <label className={labelClass}>Associated Building</label>
              <select
                value={locationForm.building_id}
                onChange={(e) =>
                  setLocationForm({
                    ...locationForm,
                    building_id: e.target.value,
                  })
                }
                className={inputClass}
              >
                <option value="">No associated building</option>
                {buildings.map((building) => (
                  <option
                    key={building.building_id}
                    value={building.building_id}
                  >
                    {building.building_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Description</label>
              <textarea
                rows={3}
                value={locationForm.description}
                onChange={(e) =>
                  setLocationForm({
                    ...locationForm,
                    description: e.target.value,
                  })
                }
                placeholder="Describe this campus location..."
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-dashed border-[#DCE7E2] pt-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Location'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Route form */}
      {modal?.type === 'route-form' && (
        <Modal
          title={modal.mode === 'edit' ? 'Edit Campus Route' : 'Add Campus Route'}
          onClose={() => setModal(null)}
        >
          <form onSubmit={saveRoute} className="space-y-4">
            <div>
              <label className={labelClass}>Source Location *</label>
              <select
                required
                value={routeForm.source_location_id}
                onChange={(e) =>
                  setRouteForm({
                    ...routeForm,
                    source_location_id: e.target.value,
                  })
                }
                className={inputClass}
              >
                <option value="">Select source location</option>
                {locations.map((location) => (
                  <option
                    key={location.location_id}
                    value={location.location_id}
                  >
                    {location.location_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-center text-[#16A34A]">
              <div className="rounded-full bg-[#DCFCE7] p-2">
                <Navigation size={18} className="rotate-90" />
              </div>
            </div>

            <div>
              <label className={labelClass}>Destination Location *</label>
              <select
                required
                value={routeForm.destination_location_id}
                onChange={(e) =>
                  setRouteForm({
                    ...routeForm,
                    destination_location_id: e.target.value,
                  })
                }
                className={inputClass}
              >
                <option value="">Select destination location</option>
                {locations.map((location) => (
                  <option
                    key={location.location_id}
                    value={location.location_id}
                  >
                    {location.location_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Distance (meters) *</label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={routeForm.distance_meters}
                onChange={(e) =>
                  setRouteForm({
                    ...routeForm,
                    distance_meters: e.target.value,
                  })
                }
                placeholder="e.g. 250"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Walking Time (minutes)</label>
              <input
                type="number"
                min="1"
                step="1"
                value={routeForm.walking_time_minutes}
                onChange={(e) =>
                  setRouteForm({
                    ...routeForm,
                    walking_time_minutes: e.target.value,
                  })
                }
                placeholder="e.g. 4"
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-dashed border-[#DCE7E2] pt-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Route'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Location details */}
      {modal?.type === 'location-details' && selectedLocation && (
        <Modal
          title="Location Details"
          onClose={() => setModal(null)}
          size="max-w-2xl"
        >
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#86EFAC] bg-gradient-to-r from-[#F0FDF4] to-[#ECFCCB]/60 p-4">
              <div className="flex items-center gap-3.5">
                <div className="rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#16A34A] p-3 text-white shadow-sm">
                  <MapPin size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-[#0A1714]">
                    {selectedLocation.location_name}
                  </h3>
                  <p className="text-sm font-bold text-[#15803D]">
                    {selectedLocation.location_type}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                <div className="mb-2 flex items-center gap-2 text-[#697D76]">
                  <Building2 size={17} className="text-[#16A34A]" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Building
                  </span>
                </div>
                <p className="font-bold text-[#0A1714]">
                  {selectedLocation.building_name || 'Not associated'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
                <div className="mb-2 flex items-center gap-2 text-[#697D76]">
                  <Route size={17} className="text-[#14B8A6]" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Routes
                  </span>
                </div>
                <p className="font-bold text-[#0A1714]">
                  {outgoingRoutes.length + incomingRoutes.length}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
              <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#697D76]">
                Description
              </h4>
              <p className="text-sm text-[#163029]">
                {selectedLocation.description || 'No description available.'}
              </p>
            </div>

            <div>
              <h4 className="mb-3 font-extrabold text-[#0A1714]">
                Connected Routes
              </h4>

              {outgoingRoutes.length === 0 && incomingRoutes.length === 0 ? (
                <p className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4 text-sm text-[#5F706A]">
                  No routes connected to this location yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {outgoingRoutes.map((route) => (
                    <div
                      key={`out-${route.route_id}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4]/60 px-4 py-3 text-sm"
                    >
                      <div className="flex items-center gap-2 font-bold text-[#0A1714]">
                        <span>{selectedLocation.location_name}</span>
                        <ArrowRight size={15} className="text-[#16A34A]" />
                        <span>{route.destination_location_name}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold text-[#15803D]">
                        <span className="inline-flex items-center gap-1">
                          <Ruler size={13} />
                          {Number(route.distance_meters).toLocaleString()} m
                        </span>
                        {route.walking_time_minutes != null && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={13} />
                            {route.walking_time_minutes} min
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  {incomingRoutes.map((route) => (
                    <div
                      key={`in-${route.route_id}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#99F6E4] bg-[#F0FDFA]/60 px-4 py-3 text-sm"
                    >
                      <div className="flex items-center gap-2 font-semibold text-[#163029]">
                        <span>{route.source_location_name}</span>
                        <ArrowRight size={15} className="text-[#14B8A6]" />
                        <span>{selectedLocation.location_name}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold text-[#0F766E]">
                        <span className="inline-flex items-center gap-1">
                          <Ruler size={13} />
                          {Number(route.distance_meters).toLocaleString()} m
                        </span>
                        {route.walking_time_minutes != null && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={13} />
                            {route.walking_time_minutes} min
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}