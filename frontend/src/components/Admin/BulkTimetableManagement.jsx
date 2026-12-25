import { useEffect, useMemo, useState } from 'react'

import {
  Trash2,
  RefreshCw,
  Filter,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CalendarDays,
  ShieldAlert,
  X,
} from 'lucide-react'

import {
  getBulkTimetableFilters,
  getBulkTimetableEntries,
  deleteSelectedTimetableEntries,
} from '../../services/adminTimetableService'

const controlClass =
  'w-full rounded-2xl border border-[#CBE6D8] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:ring-4 focus:ring-[#22C55E]/20 disabled:opacity-50'

const checkboxClass =
  'h-4 w-4 cursor-pointer rounded-md border-[#9EC7B3] accent-[#16A34A] focus:ring-2 focus:ring-[#22C55E]/30 disabled:cursor-not-allowed disabled:opacity-50'

function getErrorMessage(error) {
  const detail = error.response?.data?.detail

  if (typeof detail === 'string') return detail
  if (detail?.message) return detail.message

  return error.message || 'Something went wrong. Please try again.'
}

function formatTime(value) {
  if (!value) return '-'

  const [hour, minute] = String(value).split(':')
  const h = Number(hour)

  const suffix = h >= 12 ? 'PM' : 'AM'
  const formattedHour = h % 12 || 12

  return `${formattedHour}:${minute} ${suffix}`
}

function BulkTimetableManagement({ academicYears = [] }) {
  const [academicYear, setAcademicYear] = useState(
    academicYears[0] || '2026-27'
  )

  const [filters, setFilters] = useState({
    semester: '',
    batch_id: '',
    course_id: '',
  })

  const [filterOptions, setFilterOptions] = useState({
    semesters: [],
    batches: [],
    courses: [],
  })

  const [entries, setEntries] = useState([])
  const [selectedIds, setSelectedIds] = useState([])

  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // ================================================
  // LOAD FILTER OPTIONS
  // ================================================

  const loadFilterOptions = async (year) => {
    try {
      const response = await getBulkTimetableFilters(year)

      setFilterOptions({
        semesters: response.semesters || [],
        batches: response.batches || [],
        courses: response.courses || [],
      })
    } catch (err) {
      console.error('Bulk timetable filters error:', err)
      setError(getErrorMessage(err))
    }
  }

  // ================================================
  // LOAD TIMETABLE ENTRIES
  // ================================================

  const loadEntries = async (year, selectedFilters = filters) => {
    if (!year) {
      setEntries([])
      return
    }

    setLoading(true)
    setError('')
    setSelectedIds([])

    try {
      const params = {
        academic_year: year,
      }

      Object.entries(selectedFilters).forEach(([key, value]) => {
        if (value !== '') {
          params[key] = value
        }
      })

      const response = await getBulkTimetableEntries(params)

      setEntries(response.entries || [])
    } catch (err) {
      console.error('Bulk timetable entries error:', err)
      setEntries([])
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // ================================================
  // INITIAL LOAD AND ACADEMIC YEAR CHANGE
  // ================================================

  useEffect(() => {
    if (!academicYear) return

    loadFilterOptions(academicYear)

    const initialFilters = {
      semester: '',
      batch_id: '',
      course_id: '',
    }

    setFilters(initialFilters)
    loadEntries(academicYear, initialFilters)
  }, [academicYear])

  // ================================================
  // FILTER CHANGE
  // ================================================

  const updateFilter = (key, value) => {
    const updatedFilters = {
      ...filters,
      [key]: value,
    }

    // Changing semester resets batch and course.
    if (key === 'semester') {
      updatedFilters.batch_id = ''
      updatedFilters.course_id = ''
    }

    // Changing batch resets course.
    if (key === 'batch_id') {
      updatedFilters.course_id = ''
    }

    setFilters(updatedFilters)
    setSuccess('')

    loadEntries(academicYear, updatedFilters)
  }

  const resetFilters = () => {
    const emptyFilters = {
      semester: '',
      batch_id: '',
      course_id: '',
    }

    setFilters(emptyFilters)
    setSearch('')
    setSuccess('')

    loadEntries(academicYear, emptyFilters)
  }

  // ================================================
  // FILTERED OPTIONS
  // ================================================

  const availableBatches = useMemo(() => {
    if (!filters.semester) {
      return filterOptions.batches
    }

    return filterOptions.batches.filter(
      (batch) =>
        Number(batch.semester) === Number(filters.semester)
    )
  }, [filterOptions.batches, filters.semester])

  const availableCourses = useMemo(() => {
    if (!filters.semester) {
      return filterOptions.courses
    }

    return filterOptions.courses.filter(
      (course) =>
        Number(course.semester) === Number(filters.semester)
    )
  }, [filterOptions.courses, filters.semester])

  // ================================================
  // SEARCH
  // ================================================

  const visibleEntries = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return entries

    return entries.filter((entry) =>
      [
        entry.batch_name,
        entry.course_code,
        entry.course_name,
        entry.faculty_name,
        entry.room_number,
        entry.day_of_week,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(term)
        )
    )
  }, [entries, search])

  // ================================================
  // SELECTION
  // ================================================

  const allVisibleSelected =
    visibleEntries.length > 0 &&
    visibleEntries.every((entry) =>
      selectedIds.includes(entry.timetable_id)
    )

  const toggleEntry = (id) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    )
  }

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      const visibleIds = new Set(
        visibleEntries.map((entry) => entry.timetable_id)
      )

      setSelectedIds((previous) =>
        previous.filter((id) => !visibleIds.has(id))
      )
    } else {
      setSelectedIds((previous) => [
        ...new Set([
          ...previous,
          ...visibleEntries.map((entry) => entry.timetable_id),
        ]),
      ])
    }
  }

  // ================================================
  // SELECTIVE DELETE
  // ================================================

  const handleDeleteSelected = async () => {
    if (!selectedIds.length) {
      setError('Please select at least one timetable entry.')
      return
    }

    if (!filters.semester) {
      setError(
        'Please select a semester before deleting timetable entries.'
      )
      return
    }

    const confirmed = window.confirm(
      `You are about to permanently delete ${selectedIds.length} selected timetable entries for ${academicYear}, Semester ${filters.semester}.\n\nOnly the selected timetable rows will be deleted. Courses, students, faculty and batches will remain unchanged.\n\nDo you want to continue?`
    )

    if (!confirmed) return

    setDeleting(true)
    setError('')
    setSuccess('')

    try {
      const response = await deleteSelectedTimetableEntries({
        academic_year: academicYear,
        semester: Number(filters.semester),
        timetable_ids: selectedIds,
        confirm: true,
      })

      setSuccess(
        `${response.deleted_count} timetable entries deleted successfully.`
      )

      setSelectedIds([])

      await loadEntries(academicYear, filters)
      await loadFilterOptions(academicYear)
    } catch (err) {
      console.error('Selective timetable deletion error:', err)
      setError(getErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  // ================================================
  // REFRESH
  // ================================================

  const handleRefresh = () => {
    setError('')
    setSuccess('')

    loadFilterOptions(academicYear)
    loadEntries(academicYear, filters)
  }

  // ================================================
  // RENDER
  // ================================================

  return (
    <div className="space-y-5 rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:p-6">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-200">
              <Trash2 size={18} />
            </span>

            <h2 className="text-lg font-extrabold tracking-tight text-[#0A1714]">
              Selective Bulk Timetable Management
            </h2>
          </div>

          <p className="mt-1 text-sm text-[#5F706A]">
            Filter, select and delete specific timetable entries.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || deleting}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#163029] transition hover:bg-[#F0FDF4] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={`text-[#16A34A] ${loading ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      {/* WARNING */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#B45309]">
          <ShieldAlert size={18} />
        </span>

        <div>
          <p className="text-sm font-extrabold text-[#92400E]">
            Review before deleting
          </p>

          <p className="mt-1 text-xs font-medium leading-5 text-[#B45309]">
            Deletion permanently removes only the selected timetable
            entries. It does not delete students, courses, faculty,
            batches or semester records.
          </p>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />

          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="ml-auto rounded-lg p-1 hover:bg-red-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* SUCCESS */}
      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-3.5 text-sm font-semibold text-[#15803D]"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#16A34A]" />

          <span>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Dismiss success"
            className="ml-auto rounded-lg p-1 hover:bg-[#DCFCE7]"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* FILTERS */}
      <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <Filter size={17} />
          </span>

          <h3 className="text-sm font-extrabold text-[#0A1714]">
            Timetable Filters
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* ACADEMIC YEAR */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#52635D]">
              Academic Year
            </label>

            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              disabled={loading || deleting}
              className={controlClass}
            >
              {academicYears.length === 0 && (
                <option value="2026-27">2026-27</option>
              )}

              {academicYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          {/* SEMESTER */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#52635D]">
              Semester *
            </label>

            <select
              value={filters.semester}
              onChange={(e) => updateFilter('semester', e.target.value)}
              disabled={loading || deleting}
              className={controlClass}
            >
              <option value="">Select Semester</option>

              {filterOptions.semesters.map((semester) => (
                <option key={semester} value={semester}>
                  Semester {semester}
                </option>
              ))}
            </select>
          </div>

          {/* BATCH */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#52635D]">
              Batch
            </label>

            <select
              value={filters.batch_id}
              onChange={(e) => updateFilter('batch_id', e.target.value)}
              disabled={loading || deleting}
              className={controlClass}
            >
              <option value="">All Batches</option>

              {availableBatches.map((batch) => (
                <option key={batch.batch_id} value={batch.batch_id}>
                  {batch.batch_name}
                </option>
              ))}
            </select>
          </div>

          {/* COURSE */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#52635D]">
              Course
            </label>

            <select
              value={filters.course_id}
              onChange={(e) => updateFilter('course_id', e.target.value)}
              disabled={loading || deleting}
              className={controlClass}
            >
              <option value="">All Courses</option>

              {availableCourses.map((course) => (
                <option key={course.course_id} value={course.course_id}>
                  {course.course_code} - {course.course_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={resetFilters}
            disabled={loading || deleting}
            className="text-xs font-bold text-[#15803D] transition hover:text-[#16A34A] hover:underline disabled:opacity-50"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* SELECTION SUMMARY */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-extrabold text-[#0A1714]">
            {selectedIds.length} entries selected
          </p>

          <p className="mt-0.5 text-xs font-medium text-[#5F706A]">
            {visibleEntries.length} matching entries displayed
            {filters.semester
              ? ` · Semester ${filters.semester}`
              : ' · Select a semester to enable deletion'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDeleteSelected}
          disabled={
            selectedIds.length === 0 ||
            !filters.semester ||
            deleting ||
            loading
          }
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(220,38,38,0.22)] transition hover:-translate-y-0.5 hover:bg-red-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
        >
          {deleting ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Trash2 size={17} />
          )}

          {deleting
            ? 'Deleting Selected...'
            : `Delete Selected (${selectedIds.length})`}
        </button>
      </div>

      {/* SEARCH */}
      <div className="group relative">
        <Search
          size={17}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
        />

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search batch, course, faculty, room or day..."
          className={`${controlClass} pl-10`}
        />
      </div>

      {/* ENTRIES TABLE */}
      <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
              <th className="w-12 px-4 py-3.5">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleAllVisible}
                  disabled={
                    visibleEntries.length === 0 ||
                    loading ||
                    deleting
                  }
                  aria-label="Select all visible entries"
                  className={checkboxClass}
                />
              </th>

              <th className="px-4 py-3.5">Batch</th>
              <th className="px-4 py-3.5">Semester</th>
              <th className="px-4 py-3.5">Course</th>
              <th className="px-4 py-3.5">Faculty</th>
              <th className="px-4 py-3.5">Day</th>
              <th className="px-4 py-3.5">Time</th>
              <th className="px-4 py-3.5">Classroom</th>
              <th className="px-4 py-3.5">ID</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E7EFEA] bg-white">
            {loading ? (
              <tr>
                <td colSpan="9" className="py-12 text-center text-sm font-medium text-[#5F706A]">
                  <Loader2
                    size={24}
                    className="mx-auto mb-2 animate-spin text-[#16A34A]"
                  />
                  Loading timetable entries...
                </td>
              </tr>
            ) : visibleEntries.length === 0 ? (
              <tr>
                <td colSpan="9" className="py-12 text-center text-sm font-medium text-[#5F706A]">
                  <CalendarDays
                    size={28}
                    className="mx-auto mb-2 text-[#86EFAC]"
                  />
                  No timetable entries found for these filters.
                </td>
              </tr>
            ) : (
              visibleEntries.map((entry) => {
                const isSelected = selectedIds.includes(entry.timetable_id)

                return (
                  <tr
                    key={entry.timetable_id}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-red-50/70'
                        : 'hover:bg-[#F7FCF9]'
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleEntry(entry.timetable_id)}
                        disabled={deleting}
                        aria-label={`Select timetable entry ${entry.timetable_id}`}
                        className={checkboxClass}
                      />
                    </td>

                    <td className="px-4 py-3.5 font-bold text-[#0A1714]">
                      {entry.batch_name}
                    </td>

                    <td className="px-4 py-3.5 font-medium text-[#52635D]">
                      {entry.semester}
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#0A1714]">
                        {entry.course_code}
                      </p>

                      <p className="mt-0.5 text-xs text-[#697D76]">
                        {entry.course_name}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 font-medium text-[#52635D]">
                      {entry.faculty_name || '-'}
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-bold text-[#0F766E]">
                        {entry.day_of_week}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-[#52635D]">
                      {formatTime(entry.start_time)}
                      {' - '}
                      {formatTime(entry.end_time)}
                    </td>

                    <td className="px-4 py-3.5 font-semibold text-[#0A1714]">
                      {entry.room_number || '-'}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-xs text-[#697D76]">
                      {entry.timetable_id}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* FOOTER */}
      <div className="flex flex-col gap-2 text-xs font-semibold text-[#5F706A] sm:flex-row sm:items-center sm:justify-between">
        <span>
          Showing {visibleEntries.length} of {entries.length} entries
        </span>

        <span>
          <CheckCircle2
            size={14}
            className="mr-1 inline text-[#16A34A]"
          />
          Only explicitly selected entries can be deleted.
        </span>
      </div>
    </div>
  )
}

export default BulkTimetableManagement