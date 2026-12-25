import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Users,
  Search,
  Plus,
  Filter,
  Mail,
  Phone,
  GraduationCap,
  RefreshCw,
  AlertCircle,
  Pencil,
  Trash2,
  Eye,
  ArrowUpDown,
  Database,
  Sparkles,
} from 'lucide-react'

import {
  getStudents,
  getDepartments,
  getPrograms,
  deleteStudent,
} from '../../services/studentservice'

import {
  linearSearchStudents,
  mergeSortStudents,
  buildStudentHashTable,
  hashTableSearchStudent,
} from '../../utils/studentAlgorithms'

import AddStudent from './AddStudent'
import EditStudent from './EditStudent'
import StudentDetails from './StudentDetails'

const controlClass =
  'rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-4 py-2.5 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20'

function Students() {
  const [students, setStudents] = useState([])
  const [departments, setDepartments] = useState([])
  const [programs, setPrograms] = useState([])

  const [search, setSearch] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('All')

  // Sorting state
  const [sortBy, setSortBy] = useState('name')
  const [sortOrder, setSortOrder] = useState('asc')

  // Hash Table lookup state
  const [hashSearchTerm, setHashSearchTerm] = useState('')
  const [hashLookupKey, setHashLookupKey] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingStudentId, setEditingStudentId] = useState(null)
  const [viewingStudentId, setViewingStudentId] = useState(null)
  const [deletingStudentId, setDeletingStudentId] = useState(null)

  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  // Load student and academic data
  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [studentData, departmentData, programData] =
        await Promise.all([
          getStudents(),
          getDepartments(),
          getPrograms(),
        ])

      setStudents(studentData)
      setDepartments(departmentData)
      setPrograms(programData)
    } catch (err) {
      console.error('Error loading student data:', err)

      setError(
        err.response?.data?.detail ||
          'Unable to load student data. Please check the backend.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // DSA 1: Linear Search
  const searchedStudents = useMemo(() => {
    return linearSearchStudents(
      students,
      search,
      selectedDepartment,
      programs
    )
  }, [students, search, selectedDepartment, programs])

  // DSA 2: Merge Sort
  const filteredStudents = useMemo(() => {
    return mergeSortStudents(
      searchedStudents,
      sortBy,
      sortOrder
    )
  }, [searchedStudents, sortBy, sortOrder])

  // DSA 3: Build Hash Table
  // Registration Number -> Student Record
  const studentHashTable = useMemo(() => {
    return buildStudentHashTable(students)
  }, [students])

  // Hash Table exact registration-number lookup
  const hashLookupResult = useMemo(() => {
    if (!hashLookupKey) return null

    return hashTableSearchStudent(
      studentHashTable,
      hashLookupKey
    )
  }, [studentHashTable, hashLookupKey])

  // Get program name
  const getProgramName = (programId) => {
    const program = programs.find(
      (item) => item.program_id === programId
    )

    return program?.program_name || 'Unknown Program'
  }

  // Get department name
  const getDepartmentName = (programId) => {
    const program = programs.find(
      (item) => item.program_id === programId
    )

    return program?.department_name || 'Unknown Department'
  }

  // Generate student initials
  const getInitials = (firstName, lastName) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase()
  }

  // Format admission date
  const formatDate = (date) => {
    if (!date) return '—'

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return '—'

    return parsedDate.toLocaleDateString('en-IN')
  }

  // After adding a student
  const handleAddSuccess = async () => {
    setShowAddForm(false)
    setSearch('')
    setSelectedDepartment('All')
    setHashSearchTerm('')
    setHashLookupKey('')

    await loadData()
  }

  // After editing a student
  const handleEditSuccess = async () => {
    setEditingStudentId(null)
    setHashLookupKey('')

    await loadData()
  }

  // Delete student
  const handleDelete = async (student) => {
    const studentName =
      `${student.first_name || ''} ${student.last_name || ''}`.trim()

    const confirmed = window.confirm(
      `Are you sure you want to delete ${studentName || 'this student'} (${student.registration_number})? This action cannot be undone.`
    )

    if (!confirmed) return

    try {
      setDeletingStudentId(student.student_id)
      setError('')

      await deleteStudent(student.student_id)

      setStudents((previous) =>
        previous.filter(
          (item) => item.student_id !== student.student_id
        )
      )

      // Clear lookup if the deleted student was being searched
      setHashLookupKey('')
      setHashSearchTerm('')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to delete this student. The student may have linked academic records.'
      )
    } finally {
      setDeletingStudentId(null)
    }
  }

  // Toggle sorting direction
  const toggleSortOrder = () => {
    setSortOrder((previous) =>
      previous === 'asc' ? 'desc' : 'asc'
    )
  }

  // DSA 3: Hash Table Search Handler
  const handleHashSearch = (event) => {
    event.preventDefault()

    const registrationNumber = hashSearchTerm.trim()

    if (!registrationNumber) {
      setHashLookupKey('')
      return
    }

    setHashLookupKey(registrationNumber)
  }

  const summaryCards = [
    {
      label: 'Total Students',
      value: students.length,
      icon: Users,
      iconClass: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
      badge: 'Enrollment',
      badgeClass: 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
    },
    {
      label: 'Departments',
      value: departments.length,
      icon: GraduationCap,
      iconClass: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4] text-[#0F766E]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
      badge: 'Academic Units',
      badgeClass: 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
    },
    {
      label: 'Filtered Results',
      value: filteredStudents.length,
      icon: Filter,
      iconClass: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D] text-[#3F6212]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
      badge: 'Active View',
      badgeClass: 'border border-[#D9F99D] bg-[#F7FEE7] text-[#3F6212]',
    },
  ]

  return (
    <div className="space-y-6 p-4 pb-8 md:p-6">
      {/* Page Header */}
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
              Student Directory
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              Student Management
            </h1>

            <p className="mt-1 text-sm text-[#A7BDB5]">
              Manage student records and academic information.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(34,197,94,0.4)] transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95"
          >
            <Plus size={18} />
            Add Student
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={20} className="shrink-0 text-red-500" />

          <span>{error}</span>

          <button
            type="button"
            onClick={loadData}
            className="ml-auto rounded-xl bg-red-100 px-3 py-1 text-xs font-bold text-red-800 transition hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon

          return (
            <div
              key={card.label}
              className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.18)] ${card.hoverBorder}`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${card.ribbon}`}
              />

              <div className="mt-1 flex items-start justify-between">
                <div>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${card.badgeClass}`}
                  >
                    {card.badge}
                  </span>

                  <p className="mt-2.5 text-sm font-semibold text-[#52635D]">
                    {card.label}
                  </p>

                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A1714]">
                    {card.value}
                  </h2>
                </div>

                <div
                  className={`rounded-2xl p-3.5 shadow-2xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${card.iconClass}`}
                >
                  <Icon size={23} strokeWidth={2} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* DSA 3: Hash Table Registration Lookup */}
      <div className="rounded-3xl border border-[#CBE6D8] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-2xl border border-[#99F6E4] bg-[#F0FDFA] p-3 text-[#0F766E]">
            <Database size={22} />
          </div>

          <div>
            <h2 className="font-extrabold text-[#0A1714]">
              Hash Table Student Lookup
            </h2>

            <p className="text-xs text-[#5F706A]">
              Find a student directly using their registration number.
            </p>
          </div>
        </div>

        {/* Hash Table Search Form */}
        <form
          onSubmit={handleHashSearch}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={hashSearchTerm}
            onChange={(e) => {
              setHashSearchTerm(e.target.value)
              setHashLookupKey('')
            }}
            placeholder="Enter exact registration number..."
            className={`${controlClass} flex-1`}
          />

          <button
            type="submit"
            disabled={!hashSearchTerm.trim()}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#14B8A6] to-[#0D9488] px-5 py-2.5 text-sm font-bold text-white shadow-[0_6px_18px_rgba(13,148,136,0.28)] transition-all hover:-translate-y-0.5 hover:from-[#2DD4BF] hover:to-[#14B8A6] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Search size={17} />
            Find Student
          </button>

          <button
            type="button"
            onClick={() => {
              setHashSearchTerm('')
              setHashLookupKey('')
            }}
            className="rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#52635D] transition hover:bg-[#F2F6F4]"
          >
            Clear
          </button>
        </form>

        {/* Hash Table Search Result */}
        {hashLookupKey && (
          <div className="mt-4">
            {hashLookupResult ? (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#86EFAC] bg-[#F0FDF4] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-extrabold text-[#15803D]">
                    <span className="mr-2">✓</span>
                    Student Found
                  </p>

                  <p className="mt-2 font-bold text-[#0A1714]">
                    {hashLookupResult.first_name}{' '}
                    {hashLookupResult.last_name || ''}
                  </p>

                  <p className="mt-1 text-xs font-medium text-[#52635D]">
                    Registration Number:{' '}
                    <span className="font-mono font-bold text-[#0A1714]">
                      {hashLookupResult.registration_number}
                    </span>
                  </p>

                  <p className="mt-1 text-xs font-medium text-[#52635D]">
                    Email: {hashLookupResult.email}
                  </p>

                  <p className="mt-1 text-xs font-medium text-[#52635D]">
                    Student ID: {hashLookupResult.student_id}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setViewingStudentId(
                      hashLookupResult.student_id
                    )
                  }
                  className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2 text-sm font-bold text-white shadow-[0_6px_16px_rgba(22,163,74,0.3)] transition hover:from-[#4ADE80] hover:to-[#22C55E]"
                >
                  <Eye size={16} />
                  View Details
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                No student found with registration number:{' '}
                <strong>{hashLookupKey}</strong>
              </div>
            )}
          </div>
        )}

        {/* Hash Table Information */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dashed border-[#DCE7E2] pt-3 text-xs font-semibold text-[#5F706A]">
          <span>
            <Database size={13} className="mr-1 inline text-[#0F766E]" />
            Hash Table Entries: {studentHashTable.size}
          </span>

          <span>
            Average Lookup Complexity: O(1)
          </span>

          <span>
            Data Structure: JavaScript Map
          </span>
        </div>
      </div>

      {/* Search, Filter and Sorting */}
      <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row">
          {/* DSA 1: Linear Search */}
          <div className="group relative flex-1">
            <Search
              size={19}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
            />

            <input
              type="text"
              placeholder="Search by name, registration number or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${controlClass} w-full pl-10`}
            />
          </div>

          {/* Department Filter */}
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className={controlClass}
          >
            <option value="All">All Departments</option>

            {departments.map((department) => (
              <option
                key={department.department_id}
                value={department.department_id}
              >
                {department.department_name}
              </option>
            ))}
          </select>

          {/* DSA 2: Merge Sort Field */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={controlClass}
          >
            <option value="name">Sort by Name</option>

            <option value="registration_number">
              Sort by Registration Number
            </option>

            <option value="admission_date">
              Sort by Admission Date
            </option>
          </select>

          {/* Sort Direction */}
          <button
            type="button"
            onClick={toggleSortOrder}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#163029] transition hover:bg-[#F0FDF4]"
          >
            <ArrowUpDown size={17} className="text-[#16A34A]" />

            {sortOrder === 'asc' ? 'Ascending' : 'Descending'}
          </button>

          {/* Refresh */}
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-sm font-bold text-[#163029] transition hover:bg-[#F0FDF4] disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin text-[#16A34A]' : ''}
            />

            Refresh
          </button>
        </div>

        {/* Students Table */}
        <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
          <table className="w-full min-w-[1200px] text-left">
            <thead>
              <tr className="border-b border-[#E7EFEA] bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA] text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <th className="px-4 py-3.5">
                  Student
                </th>

                <th className="px-4 py-3.5">
                  Registration No.
                </th>

                <th className="px-4 py-3.5">
                  Department
                </th>

                <th className="px-4 py-3.5">
                  Program
                </th>

                <th className="px-4 py-3.5">
                  Semester
                </th>

                <th className="px-4 py-3.5">
                  Admission Date
                </th>

                <th className="px-4 py-3.5">
                  Contact
                </th>

                <th className="px-4 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E7EFEA] bg-white">
              {loading ? (
                <tr>
                  <td
                    colSpan="8"
                    className="px-4 py-12 text-center text-sm font-medium text-[#5F706A]"
                  >
                    Loading students...
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr
                    key={student.student_id}
                    className="group transition-colors hover:bg-[#F7FCF9]"
                  >
                    {/* Student Information */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-sm font-extrabold text-[#15803D]">
                          {getInitials(
                            student.first_name,
                            student.last_name
                          )}
                        </div>

                        <div>
                          <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                            {student.first_name}{' '}
                            {student.last_name || ''}
                          </p>

                          <p className="text-xs text-[#697D76]">
                            ID: {student.student_id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Registration Number */}
                    <td className="px-4 py-4">
                      <span className="rounded-lg border border-[#CBE6D8] bg-[#F8FBF9] px-2.5 py-1 font-mono text-xs font-bold text-[#163029]">
                        {student.registration_number}
                      </span>
                    </td>

                    {/* Department */}
                    <td className="px-4 py-4 text-sm font-medium text-[#52635D]">
                      {getDepartmentName(student.program_id)}
                    </td>

                    {/* Program */}
                    <td className="px-4 py-4 text-sm font-medium text-[#52635D]">
                      {getProgramName(student.program_id)}
                    </td>

                    {/* Semester */}
                    <td className="px-4 py-4">
                      <span className="rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#15803D]">
                        Semester {student.current_semester}
                      </span>
                    </td>

                    {/* Admission Date */}
                    <td className="px-4 py-4 text-sm font-medium text-[#52635D]">
                      {formatDate(student.admission_date)}
                    </td>

                    {/* Contact */}
                    <td className="px-4 py-4">
                      <div className="space-y-1 text-xs font-medium text-[#5F706A]">
                        <p className="flex items-center gap-2">
                          <Mail size={13} className="text-[#16A34A]" />
                          {student.email}
                        </p>

                        <p className="flex items-center gap-2">
                          <Phone size={13} className="text-[#0F766E]" />
                          {student.phone || 'Not provided'}
                        </p>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-1.5">
                        {/* View Student */}
                        <button
                          type="button"
                          onClick={() =>
                            setViewingStudentId(student.student_id)
                          }
                          title="View student details"
                          className="rounded-xl p-2 text-[#0F766E] transition hover:scale-105 hover:bg-[#CCFBF1]"
                        >
                          <Eye size={16} />
                        </button>

                        {/* Edit Student */}
                        <button
                          type="button"
                          onClick={() =>
                            setEditingStudentId(student.student_id)
                          }
                          title="Edit student"
                          className="rounded-xl p-2 text-[#B45309] transition hover:scale-105 hover:bg-[#FEF3C7]"
                        >
                          <Pencil size={16} />
                        </button>

                        {/* Delete Student */}
                        <button
                          type="button"
                          onClick={() => handleDelete(student)}
                          disabled={
                            deletingStudentId === student.student_id
                          }
                          title="Delete student"
                          className="rounded-xl p-2 text-red-600 transition hover:scale-105 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingStudentId === student.student_id ? (
                            <RefreshCw
                              size={16}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}

              {!loading && filteredStudents.length === 0 && (
                <tr>
                  <td
                    colSpan="8"
                    className="px-4 py-12 text-center text-sm font-medium text-[#5F706A]"
                  >
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="mt-4 border-t border-[#E7EFEA] pt-4 text-xs font-semibold text-[#5F706A]">
          Showing {filteredStudents.length} of {students.length} students
        </div>
      </div>

      {/* Add Student Modal */}
      {showAddForm && (
        <AddStudent
          onClose={() => setShowAddForm(false)}
          onSuccess={handleAddSuccess}
        />
      )}

      {/* Edit Student Modal */}
      {editingStudentId !== null && (
        <EditStudent
          studentId={editingStudentId}
          onClose={() => setEditingStudentId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {/* Student Details Modal */}
      {viewingStudentId !== null && (
        <StudentDetails
          studentId={viewingStudentId}
          onClose={() => setViewingStudentId(null)}
        />
      )}
    </div>
  )
}

export default Students