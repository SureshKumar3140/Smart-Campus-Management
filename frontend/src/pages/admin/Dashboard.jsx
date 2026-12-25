import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import api from '../../services/api'

import {
  Users,
  GraduationCap,
  Building2,
  BookOpen,
  CalendarDays,
  Monitor,
  FlaskConical,
  TrendingUp,
  Sparkles,
  Clock3,
  RefreshCw,
  Search,
  MapPin,
  X,
  ArrowUpRight,
  Pin,
  Zap,
  Smile,
} from 'lucide-react'

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Sector,
} from 'recharts'

const COLORS = [
  '#22C55E', // Vivid Emerald
  '#14B8A6', // Tropical Teal
  '#84CC16', // Fresh Lime
  '#F59E0B', // Warm Citrus Gold
  '#10B981', // Mint Emerald
]

const DAYS = [
  { label: 'All Days', value: 'All Days' },
  { label: 'Monday', value: 'Monday' },
  { label: 'Tuesday', value: 'Tuesday' },
  { label: 'Wednesday', value: 'Wednesday' },
  { label: 'Thursday', value: 'Thursday' },
  { label: 'Friday', value: 'Friday' },
  { label: 'Saturday', value: 'Saturday' },
  { label: 'Sunday', value: 'Sunday' },
]

const QUICK_LENSES = [
  { id: 'all', label: 'Everything', emoji: '✨' },
  { id: 'stats', label: 'Headcounts', emoji: '🌱' },
  { id: 'charts', label: 'Trends', emoji: '📈' },
  { id: 'timetable', label: 'Classes', emoji: '🗓️' },
  { id: 'rooms', label: 'Rooms & Labs', emoji: '🔬' },
]

const formatNumber = (value) =>
  Number(value ?? 0).toLocaleString('en-IN')

function useCountUp(target, duration = 750) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const end = Number(target) || 0
    if (end === 0) {
      setCount(0)
      return
    }

    let startTime = null
    let animationFrame

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.round(eased * end))

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate)
      }
    }

    animationFrame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animationFrame)
  }, [target, duration])

  return count
}

function AnimatedMetric({ value }) {
  const animated = useCountUp(value)
  return <>{formatNumber(animated)}</>
}

function SectionHeading({ title, description, icon: Icon, badge, accentClass = 'from-[#DCFCE7] to-[#BBF7D0] text-[#15803D] border-[#86EFAC]' }) {
  return (
    <div className="flex items-start gap-3.5">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border bg-gradient-to-br shadow-sm transition-transform duration-300 hover:rotate-6 hover:scale-105 ${accentClass}`}
      >
        <Icon size={20} strokeWidth={2.2} />
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-bold tracking-tight text-[#0A1714]">
            {title}
          </h2>
          {badge && (
            <span className="rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-[#5F706A]">
          {description}
        </p>
      </div>
    </div>
  )
}

function CustomAreaTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-2xl border-2 border-[#86EFAC] bg-white/95 px-4 py-3 shadow-[0_12px_30px_rgba(22,163,74,0.18)] backdrop-blur-md">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
        {label}
      </p>
      <div className="mt-1 flex items-center gap-2">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#22C55E]" />
        <p className="text-base font-extrabold text-[#0A1714]">
          {formatNumber(payload[0].value)}{' '}
          <span className="text-xs font-medium text-[#5F706A]">Students</span>
        </p>
      </div>
    </div>
  )
}

const renderActiveShape = (props) => {
  const {
    cx,
    cy,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    fill,
  } = props

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 3}
        outerRadius={outerRadius + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        cornerRadius={8}
      />
    </g>
  )
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-7 pb-8">
      <div className="flex justify-between">
        <div className="space-y-2">
          <div className="h-4 w-32 rounded-full bg-[#DCFCE7]" />
          <div className="h-8 w-48 rounded-2xl bg-[#BBF7D0]" />
        </div>
        <div className="h-11 w-48 rounded-2xl bg-[#DCFCE7]" />
      </div>
      <div className="h-36 rounded-3xl bg-gradient-to-r from-[#163029] to-[#14532D]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-36 rounded-3xl border border-[#DCFCE7] bg-white p-5">
            <div className="h-4 w-24 rounded-full bg-[#DCFCE7]" />
            <div className="mt-4 h-9 w-24 rounded-xl bg-[#BBF7D0]" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="h-80 rounded-3xl border border-[#DCFCE7] bg-white p-6" />
        <div className="h-80 rounded-3xl border border-[#DCFCE7] bg-white p-6" />
      </div>
    </div>
  )
}

function Dashboard() {
  const [stats, setStats] = useState(null)
  const [departmentData, setDepartmentData] = useState([])
  const [enrollmentData, setEnrollmentData] = useState([])
  const [timetable, setTimetable] = useState([])
  const [classroomData, setClassroomData] = useState(null)

  const [selectedDay, setSelectedDay] = useState('All Days')
  const [searchQuery, setSearchQuery] = useState('')
  const [activePieIndex, setActivePieIndex] = useState(null)
  const [activeLens, setActiveLens] = useState('all')
  const [pinnedRowKey, setPinnedRowKey] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const bannerRef = useRef(null)
  const statsRef = useRef(null)
  const chartsRef = useRef(null)
  const timetableRef = useRef(null)
  const roomsRef = useRef(null)

  const [spotlight, setSpotlight] = useState({ x: 70, y: 30, active: false })

  const handleBannerMouseMove = (e) => {
    if (!bannerRef.current) return
    const rect = bannerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const handleSelectLens = (lensId) => {
    setActiveLens(lensId)
    const targetMap = {
      stats: statsRef,
      charts: chartsRef,
      timetable: timetableRef,
      rooms: roomsRef,
    }
    const ref = targetMap[lensId]
    if (ref?.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const [
        statsResponse,
        departmentResponse,
        enrollmentResponse,
        timetableResponse,
        classroomResponse,
      ] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/departments'),
        api.get('/dashboard/enrollment'),
        api.get('/dashboard/timetable'),
        api.get('/dashboard/classrooms'),
      ])

      setStats(statsResponse.data)
      setDepartmentData(
        departmentResponse.data.map((item, index) => ({
          ...item,
          fill: COLORS[index % COLORS.length],
        }))
      )
      setEnrollmentData(enrollmentResponse.data)
      setTimetable(timetableResponse.data)
      setClassroomData(classroomResponse.data)
      setError('')
    } catch (err) {
      console.error(
        'Dashboard API error:',
        err.response?.status,
        err.response?.data || err.message
      )

      setError(
        err.response?.data?.detail ||
          'Unable to load dashboard data. Please check the backend connection.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const dayCounts = useMemo(() => {
    const counts = { 'All Days': timetable.length }
    timetable.forEach((item) => {
      counts[item.day_of_week] = (counts[item.day_of_week] || 0) + 1
    })
    return counts
  }, [timetable])

  const filteredTimetable = useMemo(() => {
    return timetable.filter((item) => {
      const matchesDay =
        selectedDay === 'All Days' || item.day_of_week === selectedDay

      if (!matchesDay) return false
      if (!searchQuery.trim()) return true

      const q = searchQuery.toLowerCase()
      return (
        item.course_code?.toLowerCase().includes(q) ||
        item.course_name?.toLowerCase().includes(q) ||
        item.faculty_name?.toLowerCase().includes(q) ||
        item.room_number?.toString().toLowerCase().includes(q) ||
        item.building_name?.toLowerCase().includes(q)
      )
    })
  }, [timetable, selectedDay, searchQuery])

  const classroomPercentage = (count) => {
    if (!classroomData || classroomData.total_classrooms === 0) {
      return 0
    }

    return Math.min(
      100,
      (count / classroomData.total_classrooms) * 100
    )
  }

  const summaryCards = [
    {
      title: 'Total Students',
      value: stats?.students ?? 0,
      icon: Users,
      subtitle: 'Registered students',
      iconColor: 'text-[#15803D]',
      iconBg: 'bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0]',
      ribbon: 'from-[#22C55E] via-[#4ADE80] to-[#16A34A]',
      hoverBorder: 'hover:border-[#4ADE80]',
      hoverShadow: 'hover:shadow-[0_18px_34px_-8px_rgba(34,197,94,0.22)]',
      tag: 'Active Learners',
      tagBg: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
    },
    {
      title: 'Total Faculty',
      value: stats?.faculty ?? 0,
      icon: GraduationCap,
      subtitle: 'Teaching staff',
      iconColor: 'text-[#0F766E]',
      iconBg: 'bg-gradient-to-br from-[#CCFBF1] to-[#99F6E4]',
      ribbon: 'from-[#14B8A6] via-[#2DD4BF] to-[#0D9488]',
      hoverBorder: 'hover:border-[#2DD4BF]',
      hoverShadow: 'hover:shadow-[0_18px_34px_-8px_rgba(20,184,166,0.22)]',
      tag: 'Mentors',
      tagBg: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    },
    {
      title: 'Total Classrooms',
      value: stats?.classrooms ?? 0,
      icon: Building2,
      subtitle: 'Learning spaces',
      iconColor: 'text-[#3F6212]',
      iconBg: 'bg-gradient-to-br from-[#ECFCCB] to-[#D9F99D]',
      ribbon: 'from-[#84CC16] via-[#A3E635] to-[#65A30D]',
      hoverBorder: 'hover:border-[#A3E635]',
      hoverShadow: 'hover:shadow-[0_18px_34px_-8px_rgba(132,204,22,0.22)]',
      tag: 'Campus Zones',
      tagBg: 'bg-[#F7FEE7] text-[#3F6212] border-[#D9F99D]',
    },
    {
      title: 'Total Courses',
      value: stats?.courses ?? 0,
      icon: BookOpen,
      subtitle: 'Academic courses',
      iconColor: 'text-[#B45309]',
      iconBg: 'bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A]',
      ribbon: 'from-[#F59E0B] via-[#FBBF24] to-[#D97706]',
      hoverBorder: 'hover:border-[#FBBF24]',
      hoverShadow: 'hover:shadow-[0_18px_34px_-8px_rgba(245,158,11,0.22)]',
      tag: 'Curriculum',
      tagBg: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    },
  ]

  const totalDepartmentStudents = departmentData.reduce(
    (total, item) => total + (Number(item.value) || 0),
    0
  )

  const activeDepartment =
    activePieIndex !== null ? departmentData[activePieIndex] : null

  if (loading) {
    return <DashboardSkeleton />
  }

  if (error) {
    return (
      <div className="rounded-3xl border-2 border-red-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-red-50 p-3 text-red-500">
              <RefreshCw size={20} />
            </div>
            <div>
              <h2 className="font-bold text-[#0A1714]">
                Dashboard unavailable
              </h2>
              <p className="mt-1 text-sm text-red-600">{error}</p>
            </div>
          </div>

          <button
            onClick={() => {
              setLoading(true)
              fetchDashboardData()
            }}
            className="inline-flex items-center gap-2 self-start rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#22C55E]/25 transition-all hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] active:scale-95 sm:self-auto"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-7 pb-10">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#86EFAC] bg-gradient-to-r from-[#F0FDF4] to-[#ECFCCB] px-3.5 py-1 shadow-2xs">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22C55E] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
            </span>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#15803D]">
              Administration
            </p>
          </div>

          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#0A1714] sm:text-[30px]">
            <span>Dashboard</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#16A34A]">
              <Smile size={18} />
            </span>
          </h1>

          <p className="mt-1 text-sm text-[#52635D]">
            Here's what's happening across your campus.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="flex items-center gap-2 rounded-2xl border border-[#CBE6D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#163029] shadow-[0_4px_14px_rgba(22,163,74,0.06)]">
            <CalendarDays size={16} className="text-[#16A34A]" />
            Smart Campus Overview
          </div>

          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            aria-label="Refresh dashboard"
            title="Refresh data"
            className="inline-flex items-center justify-center rounded-2xl border border-[#CBE6D8] bg-white p-2.5 text-[#15803D] shadow-[0_4px_14px_rgba(22,163,74,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#22C55E] hover:bg-[#F0FDF4] active:scale-90 disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? 'animate-spin text-[#16A34A]' : ''}
            />
          </button>
        </div>
      </div>

      {/* Playful & Vibrant Deep Forest Pine Hero Banner */}
      <div
        ref={bannerRef}
        onMouseMove={handleBannerMouseMove}
        onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
        className="relative overflow-hidden rounded-3xl border border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-5 text-white shadow-[0_18px_42px_-12px_rgba(10,23,20,0.34)] sm:p-7"
      >
        {/* Cursor-Tracking Multi-Hue Glow */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />

        {/* Decorative Playful Orbs */}
        <div className="pointer-events-none absolute -right-12 -top-16 h-60 w-60 rounded-full bg-[#22C55E]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-[#84CC16]/15 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#4ADE80]/35 bg-[#22C55E]/15 px-3.5 py-1 text-[#86EFAC]">
              <Sparkles size={14} className="animate-bounce" />
              <span className="text-xs font-bold tracking-wide">
                Smart Campus Management
              </span>
            </div>

            <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              Everything in one place.
            </h2>

            <p className="mt-1.5 text-sm leading-6 text-[#A7BDB5]">
              Monitor academic activities, manage campus resources and keep track of your institution.
            </p>

            {/* Interactive Quick-Jump Lens Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {QUICK_LENSES.map((lens) => {
                const isSelected = activeLens === lens.id
                return (
                  <button
                    key={lens.id}
                    type="button"
                    onClick={() => handleSelectLens(lens.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_18px_rgba(34,197,94,0.4)]'
                        : 'border border-white/10 bg-white/5 text-[#C7D6D0] hover:border-[#4ADE80]/50 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span>{lens.emoji}</span>
                    <span>{lens.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Playful Floating Badge */}
          <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-[#4ADE80] via-[#22C55E] to-[#15803D] text-white shadow-[0_12px_28px_rgba(34,197,94,0.45)] transition-all duration-300 hover:-rotate-6 hover:scale-110 lg:flex">
            <GraduationCap size={38} strokeWidth={1.9} />
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <section ref={statsRef} className="scroll-mt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#0A1714]">
            <Zap size={15} className="text-[#16A34A]" />
            Campus at a glance
          </h2>
          <span className="rounded-full bg-[#F0FDF4] px-3 py-0.5 text-xs font-semibold text-[#15803D]">
            Overall statistics
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon

            return (
              <div
                key={card.title}
                className={`group relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:-translate-y-1.5 ${card.hoverBorder} ${card.hoverShadow}`}
              >
                {/* Colorful Top Ribbon */}
                <div
                  className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${card.ribbon} opacity-85 transition-opacity group-hover:opacity-100`}
                />

                <div className="mt-1 flex items-start justify-between">
                  <div>
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${card.tagBg}`}
                    >
                      {card.tag}
                    </span>

                    <p className="mt-2.5 text-sm font-semibold text-[#52635D]">
                      {card.title}
                    </p>

                    <h3 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0A1714]">
                      <AnimatedMetric value={card.value} />
                    </h3>

                    <p className="mt-1.5 text-xs text-[#697D76]">
                      {card.subtitle}
                    </p>
                  </div>

                  <div
                    className={`rounded-2xl p-3.5 shadow-xs transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 ${card.iconBg} ${card.iconColor}`}
                  >
                    <Icon size={23} strokeWidth={2} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Charts */}
      <section
        ref={chartsRef}
        className="grid scroll-mt-6 grid-cols-1 gap-5 xl:grid-cols-2"
      >
        {/* Enrollment chart */}
        <div className="rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:border-[#86EFAC] sm:p-6">
          <div className="mb-5">
            <SectionHeading
              title="Student Enrollment"
              description="Monthly student admission trends"
              icon={TrendingUp}
              badge="Live Trend"
            />
          </div>

          <div className="h-[285px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={enrollmentData}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="enrollmentPlayfulGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#22C55E" stopOpacity={0.36} />
                    <stop offset="55%" stopColor="#14B8A6" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#22C55E" stopOpacity={0.01} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#E7EFEA"
                  strokeDasharray="4 5"
                  vertical={false}
                />

                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5F706A', fontSize: 11, fontWeight: 600 }}
                  dy={10}
                />

                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5F706A', fontSize: 11, fontWeight: 600 }}
                />

                <Tooltip content={<CustomAreaTooltip />} />

                <Area
                  type="monotone"
                  dataKey="students"
                  name="Students"
                  stroke="#16A34A"
                  fill="url(#enrollmentPlayfulGrad)"
                  strokeWidth={3}
                  activeDot={{
                    r: 6,
                    stroke: '#22C55E',
                    strokeWidth: 3,
                    fill: '#FFFFFF',
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department chart */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] transition-all duration-300 hover:border-[#86EFAC] sm:p-6">
          <div className="mb-3">
            <SectionHeading
              title="Department Distribution"
              description="Students enrolled across departments"
              icon={Building2}
              accentClass="from-[#CCFBF1] to-[#99F6E4] text-[#0F766E] border-[#5EEAD4]"
            />
          </div>

          {departmentData.length > 0 ? (
            <div className="flex flex-col items-center">
              <div className="relative h-[225px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={departmentData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={92}
                      paddingAngle={4}
                      stroke="none"
                      activeIndex={activePieIndex}
                      activeShape={renderActiveShape}
                      onMouseEnter={(_, index) => setActivePieIndex(index)}
                      onMouseLeave={() => setActivePieIndex(null)}
                    >
                      {departmentData.map((entry, index) => (
                        <Cell
                          key={`department-${index}`}
                          fill={entry.fill}
                          className="cursor-pointer transition-opacity duration-200"
                          opacity={
                            activePieIndex === null || activePieIndex === index
                              ? 1
                              : 0.4
                          }
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-12 text-center">
                  <span className="text-2xl font-extrabold text-[#0A1714]">
                    {formatNumber(
                      activeDepartment
                        ? activeDepartment.value
                        : totalDepartmentStudents
                    )}
                  </span>
                  <span className="mt-0.5 line-clamp-1 max-w-[115px] rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                    {activeDepartment ? activeDepartment.name : 'Students'}
                  </span>
                </div>
              </div>

              {/* Interactive Colorful Legend Pills */}
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {departmentData.map((dept, index) => {
                  const isActive = activePieIndex === index
                  return (
                    <button
                      key={dept.name}
                      type="button"
                      onMouseEnter={() => setActivePieIndex(index)}
                      onMouseLeave={() => setActivePieIndex(null)}
                      onClick={() =>
                        setActivePieIndex(isActive ? null : index)
                      }
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition-all duration-200 active:scale-95 ${
                        isActive
                          ? '-translate-y-0.5 border-[#22C55E] bg-[#F0FDF4] font-bold text-[#0A1714] shadow-sm'
                          : 'border-[#E2EBE7] bg-[#F8FBF9] font-medium text-[#52635D] hover:border-[#86EFAC] hover:bg-white'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shadow-2xs"
                        style={{ backgroundColor: dept.fill }}
                      />
                      <span>{dept.name}</span>
                      <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                        {formatNumber(dept.value)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="flex h-[280px] items-center justify-center text-sm text-[#5F706A]">
              No department data available.
            </div>
          )}
        </div>
      </section>

      {/* Timetable */}
      <section
        ref={timetableRef}
        className="scroll-mt-6 rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:p-6"
      >
        <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <SectionHeading
            title="Timetable Overview"
            description="Scheduled classes across the campus"
            icon={CalendarDays}
            badge={`${filteredTimetable.length} / ${timetable.length}`}
            accentClass="from-[#ECFCCB] to-[#D9F99D] text-[#3F6212] border-[#A3E635]"
          />

          {/* Live Search Input */}
          <div className="relative w-full sm:w-72">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#16A34A]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search course, faculty, room..."
              className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-2.5 pl-9 pr-8 text-xs font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-0.5 text-[#697D76] hover:bg-[#DCFCE7] hover:text-[#0A1714]"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Day Filter Pills */}
        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1.5">
          {DAYS.map((day) => {
            const isSelected = selectedDay === day.value
            const count = dayCounts[day.value] || 0

            return (
              <button
                key={day.value}
                onClick={() => setSelectedDay(day.value)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold transition-all duration-200 active:scale-95 ${
                  isSelected
                    ? '-translate-y-0.5 bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_16px_rgba(22,163,74,0.35)]'
                    : 'border border-[#E2EBE7] bg-[#F4F8F6] text-[#52635D] hover:-translate-y-0.5 hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]'
                }`}
              >
                <span>{day.label}</span>
                <span
                  className={`rounded-lg px-1.5 py-0.5 text-[10px] font-extrabold ${
                    isSelected
                      ? 'bg-white/25 text-white'
                      : 'bg-white text-[#15803D]'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#E2EBE7]">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="bg-gradient-to-r from-[#F0FDF4] via-[#F4F8F6] to-[#F0FDFA]">
              <tr className="text-[11px] font-bold uppercase tracking-wider text-[#163029]">
                <th className="px-4 py-3.5">Course</th>
                <th className="px-4 py-3.5">Faculty</th>
                <th className="px-4 py-3.5">Day</th>
                <th className="px-4 py-3.5">Time</th>
                <th className="px-4 py-3.5">Room</th>
                <th className="px-4 py-3.5">Building</th>
              </tr>
            </thead>

            <tbody>
              {filteredTimetable.length > 0 ? (
                filteredTimetable.map((item, index) => {
                  const rowKey = `${item.course_code}-${item.day_of_week}-${index}`
                  const isPinned = pinnedRowKey === rowKey

                  return (
                    <tr
                      key={rowKey}
                      onClick={() =>
                        setPinnedRowKey(isPinned ? null : rowKey)
                      }
                      title="Click to pin or unpin row"
                      className={`group cursor-pointer border-t border-[#E7EFEA] transition-all duration-150 ${
                        isPinned
                          ? 'bg-[#DCFCE7]/60 ring-1 ring-inset ring-[#22C55E]/40'
                          : 'hover:bg-[#F7FCF9]'
                      }`}
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-[#0A1714] transition-colors group-hover:text-[#15803D]">
                            {item.course_code}
                          </p>
                          {isPinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A] px-2 py-0.5 text-[10px] font-bold text-white">
                              <Pin size={10} /> Pinned
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#5F706A]">
                          {item.course_name}
                        </p>
                      </td>

                      <td className="px-4 py-4 font-medium text-[#52635D]">
                        {item.faculty_name}
                      </td>

                      <td className="px-4 py-4">
                        <span className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-2.5 py-1.5 text-xs font-bold text-[#15803D]">
                          {item.day_of_week}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-xs font-medium text-[#52635D]">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FBF9] px-2.5 py-1">
                          <Clock3 size={13} className="text-[#16A34A]" />
                          {item.start_time} - {item.end_time}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-[#52635D]">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F0FDFA] px-2.5 py-1 text-xs font-bold text-[#0F766E]">
                          <MapPin size={13} className="text-[#14B8A6]" />
                          {item.room_number}
                        </span>
                      </td>

                      <td className="px-4 py-4 font-medium text-[#52635D]">
                        {item.building_name}
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td
                    colSpan="6"
                    className="px-4 py-12 text-center text-sm text-[#5F706A]"
                  >
                    <p className="font-semibold text-[#163029]">
                      No classes scheduled for {selectedDay}.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDay('All Days')
                        setSearchQuery('')
                      }}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#DCFCE7] px-3.5 py-1.5 text-xs font-bold text-[#15803D] transition hover:bg-[#BBF7D0]"
                    >
                      Show all classes
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#697D76]">
          <p>
            Showing {filteredTimetable.length} of {timetable.length} scheduled classes
          </p>

          {(selectedDay !== 'All Days' || searchQuery) && (
            <button
              onClick={() => {
                setSelectedDay('All Days')
                setSearchQuery('')
              }}
              className="inline-flex items-center gap-1 font-bold text-[#16A34A] hover:underline"
            >
              All Days <ArrowUpRight size={13} />
            </button>
          )}
        </div>
      </section>

      {/* Classroom overview */}
      <section
        ref={roomsRef}
        className="scroll-mt-6 rounded-3xl border border-[#E2EBE7] bg-white p-5 shadow-[0_4px_18px_rgba(10,23,20,0.04)] sm:p-6"
      >
        <div className="mb-5">
          <SectionHeading
            title="Classroom Overview"
            description="Classroom and laboratory distribution"
            icon={Building2}
            accentClass="from-[#FEF3C7] to-[#FDE68A] text-[#B45309] border-[#FBBF24]"
          />
        </div>

        {/* Classroom statistics */}
        <div className="mb-7 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="group rounded-2xl border-2 border-[#BBF7D0] bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7]/50 p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#22C55E] hover:shadow-md">
            <div className="flex items-center gap-2 text-[#15803D]">
              <Building2 size={18} className="transition-transform duration-300 group-hover:scale-115 group-hover:rotate-6" />
              <span className="text-xs font-bold">Total Rooms</span>
            </div>
            <h3 className="mt-3 text-2xl font-extrabold text-[#0A1714]">
              <AnimatedMetric value={classroomData?.total_classrooms} />
            </h3>
          </div>

          <div className="group rounded-2xl border-2 border-[#99F6E4] bg-gradient-to-br from-[#F0FDFA] to-[#CCFBF1]/50 p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#14B8A6] hover:shadow-md">
            <div className="flex items-center gap-2 text-[#0F766E]">
              <Users size={18} className="transition-transform duration-300 group-hover:scale-115 group-hover:-rotate-6" />
              <span className="text-xs font-bold">Total Capacity</span>
            </div>
            <h3 className="mt-3 text-2xl font-extrabold text-[#0A1714]">
              <AnimatedMetric value={classroomData?.total_capacity} />
            </h3>
          </div>

          <div className="group rounded-2xl border-2 border-[#D9F99D] bg-gradient-to-br from-[#F7FEE7] to-[#ECFCCB]/60 p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#84CC16] hover:shadow-md">
            <div className="flex items-center gap-2 text-[#3F6212]">
              <Monitor size={18} className="transition-transform duration-300 group-hover:scale-115 group-hover:rotate-6" />
              <span className="text-xs font-bold">Registered Rooms</span>
            </div>
            <h3 className="mt-3 text-2xl font-extrabold text-[#0A1714]">
              <AnimatedMetric
                value={
                  (classroomData?.classrooms ?? 0) +
                  (classroomData?.laboratories ?? 0)
                }
              />
            </h3>
          </div>
        </div>

        {/* Room distribution */}
        <div className="space-y-6">
          <div className="group">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#163029]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A] transition-transform group-hover:scale-110">
                  <Building2 size={15} />
                </span>
                Classrooms
              </div>
              <span className="rounded-full bg-[#F0FDF4] px-3 py-0.5 text-sm font-extrabold text-[#15803D]">
                {classroomData?.classrooms ?? 0}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-[#E7EFEA] p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4ADE80] via-[#22C55E] to-[#16A34A] transition-all duration-700"
                style={{
                  width: `${classroomPercentage(
                    classroomData?.classrooms ?? 0
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="group">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#163029]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#CCFBF1] text-[#0D9488] transition-transform group-hover:scale-110">
                  <FlaskConical size={15} />
                </span>
                Laboratories
              </div>
              <span className="rounded-full bg-[#F0FDFA] px-3 py-0.5 text-sm font-extrabold text-[#0F766E]">
                {classroomData?.laboratories ?? 0}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-[#E7EFEA] p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2DD4BF] via-[#14B8A6] to-[#0D9488] transition-all duration-700"
                style={{
                  width: `${classroomPercentage(
                    classroomData?.laboratories ?? 0
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>

        <p className="mt-6 text-xs text-[#697D76]">
          Distribution is based on room type, not real-time room occupancy.
        </p>
      </section>
    </div>
  )
}

export default Dashboard