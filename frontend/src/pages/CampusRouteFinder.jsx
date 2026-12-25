import { useEffect, useMemo, useRef, useState } from 'react'
import {
  MapPinned,
  MapPin,
  Navigation,
  Route,
  Clock,
  Ruler,
  ArrowRight,
  Search,
  RefreshCw,
  Footprints,
  Sparkles,
} from 'lucide-react'

import navigationService from '../services/navigationService'

const inputClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20 disabled:opacity-60'

export default function CampusRouteFinder() {
  const [locations, setLocations] = useState([])
  const [routes, setRoutes] = useState([])

  const [sourceId, setSourceId] = useState('')
  const [destinationId, setDestinationId] = useState('')

  const [search, setSearch] = useState('')
  const [result, setResult] = useState(null)

  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const heroRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const fetchData = async () => {
    setLoading(true)
    setError('')

    try {
      const [locationResponse, routeResponse] = await Promise.all([
        navigationService.getLocations(),
        navigationService.getRoutes(),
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
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load campus navigation information.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const filteredRoutes = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return routes

    return routes.filter(
      (route) =>
        route.source_location_name?.toLowerCase().includes(query) ||
        route.destination_location_name?.toLowerCase().includes(query)
    )
  }, [routes, search])

  const findRoute = async (event) => {
    event.preventDefault()

    if (!sourceId || !destinationId) {
      setError('Please select both locations.')
      return
    }

    if (sourceId === destinationId) {
      setError('Starting point and destination cannot be the same.')
      return
    }

    setSearching(true)
    setError('')
    setSuccess('')
    setResult(null)

    try {
      const response = await navigationService.lookupRoute(
        sourceId,
        destinationId
      )

      setResult(response.data)
      setSuccess('Route found successfully.')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'No direct route was found between these locations.'
      )
    } finally {
      setSearching(false)
    }
  }

  const selectRoute = (route) => {
    setSourceId(String(route.source_location_id))
    setDestinationId(String(route.destination_location_id))
    setResult(route)
    setError('')
    setSuccess('Route selected from the campus route list.')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearSearch = () => {
    setSourceId('')
    setDestinationId('')
    setResult(null)
    setError('')
    setSuccess('')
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
            background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.25), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
            <Sparkles size={12} className="animate-pulse" />
            Wayfinding & Walking Paths
          </div>

          <div className="flex items-center gap-2.5">
            <MapPinned size={27} className="text-[#86EFAC]" />
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Campus Navigation
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#A7BDB5]">
            Find walking routes between locations across the campus.
          </p>
        </div>
      </div>

      {/* Route Finder */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <Navigation size={18} />
            </span>
            <h2 className="font-extrabold text-[#0A1714]">
              Find a Campus Route
            </h2>
          </div>
          <p className="mt-1 text-sm text-[#5F706A]">
            Choose your starting point and destination.
          </p>
        </div>

        <form onSubmit={findRoute} className="space-y-5 p-5 sm:p-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#52635D]">
                <MapPin size={16} className="text-[#16A34A]" />
                Starting Location
              </label>

              <select
                required
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className={inputClass}
                disabled={loading}
              >
                <option value="">Select starting location</option>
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
              <label className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#52635D]">
                <MapPin size={16} className="text-red-500" />
                Destination
              </label>

              <select
                required
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                className={inputClass}
                disabled={loading}
              >
                <option value="">Select destination</option>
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
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={searching || loading}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(22,163,74,0.3)] transition hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] disabled:opacity-60 disabled:hover:translate-y-0"
            >
              <Navigation size={17} />
              {searching ? 'Finding Route...' : 'Find Route'}
            </button>

            <button
              type="button"
              onClick={clearSearch}
              className="rounded-2xl border border-[#CBE6D8] bg-white px-5 py-2.5 text-sm font-bold text-[#163029] transition hover:bg-[#F0FDF4]"
            >
              Clear
            </button>
          </div>
        </form>
      </div>

      {/* Messages */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] px-4 py-3 text-sm font-bold text-[#15803D]"
        >
          {success}
        </div>
      )}

      {/* Route Result */}
      {result && (
        <div className="overflow-hidden rounded-3xl border border-[#86EFAC] bg-white shadow-[0_12px_32px_-10px_rgba(22,163,74,0.16)]">
          <div className="flex items-center gap-2.5 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] px-5 py-4 sm:px-6">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <Route size={18} />
            </span>
            <h2 className="font-extrabold text-[#0A1714]">
              Route Details
            </h2>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <div className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] p-4 text-center sm:flex-1">
                <MapPin className="mx-auto mb-2 text-[#16A34A]" size={23} />
                <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                  Starting Point
                </p>
                <p className="mt-1 font-extrabold text-[#0A1714]">
                  {result.source_location_name ||
                    locations.find(
                      (l) => String(l.location_id) === String(sourceId)
                    )?.location_name ||
                    'Starting location'}
                </p>
              </div>

              <ArrowRight
                className="rotate-90 text-[#16A34A] sm:rotate-0"
                size={25}
              />

              <div className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] p-4 text-center sm:flex-1">
                <MapPin className="mx-auto mb-2 text-red-500" size={23} />
                <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                  Destination
                </p>
                <p className="mt-1 font-extrabold text-[#0A1714]">
                  {result.destination_location_name ||
                    locations.find(
                      (l) => String(l.location_id) === String(destinationId)
                    )?.location_name ||
                    'Destination'}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="relative overflow-hidden rounded-2xl border border-[#99F6E4] bg-gradient-to-br from-[#F0FDFA] to-[#CCFBF1]/50 p-5 text-center">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#14B8A6] to-[#0D9488]" />
                <Ruler className="mx-auto mb-2 text-[#0F766E]" size={25} />
                <p className="text-xs font-bold uppercase tracking-wider text-[#52635D]">
                  Total Distance
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
                  {Number(result.distance_meters).toLocaleString()} m
                </p>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-[#86EFAC] bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7]/50 p-5 text-center">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#22C55E] to-[#16A34A]" />
                <Clock className="mx-auto mb-2 text-[#15803D]" size={25} />
                <p className="text-xs font-bold uppercase tracking-wider text-[#52635D]">
                  Estimated Walking Time
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#0A1714]">
                  {result.walking_time_minutes != null
                    ? `${result.walking_time_minutes} min`
                    : 'Not available'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-3.5 text-sm font-medium text-[#52635D]">
              <Footprints size={19} className="shrink-0 text-[#16A34A]" />
              This result represents a direct route recorded in the campus
              database.
            </div>
          </div>
        </div>
      )}

      {/* Available Routes */}
      <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="flex flex-col justify-between gap-3 border-b border-[#E7EFEA] bg-gradient-to-r from-[#F8FBF9] to-[#F0FDF4]/50 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                <Route size={18} />
              </span>
              <h2 className="font-extrabold text-[#0A1714]">
                Available Campus Routes
              </h2>
            </div>
            <p className="mt-1 text-xs font-medium text-[#5F706A]">
              Browse routes already defined by the campus administrator.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#CBE6D8] bg-white px-3.5 py-2 text-sm font-bold text-[#163029] transition hover:bg-[#F0FDF4]"
          >
            <RefreshCw size={15} className="text-[#16A34A]" />
            Refresh
          </button>
        </div>

        <div className="border-b border-[#E7EFEA] p-4 sm:px-6">
          <div className="group relative max-w-md">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search source or destination..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm font-bold text-[#163029]">
            Loading routes...
          </div>
        ) : (
          <div className="divide-y divide-[#E7EFEA]">
            {filteredRoutes.map((route) => (
              <button
                key={route.route_id}
                type="button"
                onClick={() => selectRoute(route)}
                className="group flex w-full flex-col justify-between gap-3 p-4 text-left transition-all duration-200 hover:bg-[#F0FDF4]/80 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex items-center gap-3.5">
                  <div className="rounded-2xl bg-[#DCFCE7] p-3 text-[#15803D] transition-transform duration-200 group-hover:scale-105">
                    <Route size={20} />
                  </div>

                  <div>
                    <p className="font-bold text-[#0A1714]">
                      {route.source_location_name}
                    </p>
                    <div className="my-1 flex items-center gap-2 text-xs font-semibold text-[#5F706A]">
                      <ArrowRight size={13} className="text-[#16A34A]" />
                      <span>{route.destination_location_name}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pl-12 text-xs font-semibold text-[#5F706A] sm:pl-0">
                  <span className="flex items-center gap-1.5">
                    <Ruler size={15} className="text-[#0F766E]" />
                    {route.distance_meters} m
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock size={15} className="text-[#15803D]" />
                    {route.walking_time_minutes != null
                      ? `${route.walking_time_minutes} min`
                      : 'Time unavailable'}
                  </span>
                  <span className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-3 py-1 font-bold text-[#15803D] transition group-hover:bg-[#DCFCE7]">
                    View route
                  </span>
                </div>
              </button>
            ))}

            {filteredRoutes.length === 0 && (
              <div className="p-10 text-center text-sm font-medium text-[#5F706A]">
                No campus routes found.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}