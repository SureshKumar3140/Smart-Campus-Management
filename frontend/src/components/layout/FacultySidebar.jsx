import { useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  BookOpen,
  Users,
  CalendarDays,
  ClipboardCheck,
  UserRound,
  GraduationCap,
  LogOut,
  X,
  Package,
  MapPinned,
  Bell,
} from 'lucide-react'

const menuItems = [
  {
    name: 'Dashboard',
    path: '/faculty',
    icon: LayoutDashboard,
    end: true,
  },
  {
    name: 'My Courses',
    path: '/faculty/courses',
    icon: BookOpen,
  },
  {
    name: 'My Students',
    path: '/faculty/students',
    icon: Users,
  },
  {
    name: 'Timetable',
    path: '/faculty/timetable',
    icon: CalendarDays,
  },
  {
    name: 'Attendance',
    path: '/faculty/attendance',
    icon: ClipboardCheck,
  },
  {
    name: 'Resource Booking',
    path: '/faculty/resources',
    icon: Package,
  },
  {
    name: 'Campus Navigation',
    path: '/faculty/navigation',
    icon: MapPinned,
  },
  {
    name: 'Notifications',
    path: '/faculty/notifications',
    icon: Bell,
  },
  {
    name: 'My Profile',
    path: '/faculty/profile',
    icon: UserRound,
  },
]

export default function FacultySidebar({ onClose, onLogout }) {
  const brandRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 65, y: 35, active: false })

  const handleMouseMove = (e) => {
    if (!brandRef.current) return
    const rect = brandRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#244B3F] bg-gradient-to-b from-[#163029] via-[#10241F] to-[#0A1714] text-white shadow-[12px_0_36px_-12px_rgba(10,23,20,0.45)]">
      <div
        ref={brandRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
        className="relative flex h-20 items-center justify-between overflow-hidden border-b border-[#244B3F] px-6"
      >
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(240px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.25), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#22C55E]/20 blur-2xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#4ADE80]/30 bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_18px_rgba(34,197,94,0.35)]">
            <GraduationCap size={22} />
          </div>

          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white">
              SmartCampus
            </h1>
            <p className="text-xs font-semibold text-[#86EFAC]">
              Faculty Portal
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="relative z-10 rounded-xl p-2 text-[#A7BDB5] transition hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-6">
        <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-wider text-[#86EFAC]/75">
          Faculty Workspace
        </p>

        {menuItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition-all duration-200 ${
                  isActive
                    ? 'border border-[#4ADE80]/40 bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_8px_20px_rgba(22,163,74,0.35)]'
                    : 'border border-transparent text-[#A7BDB5] hover:border-[#244B3F] hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={19}
                    className={`shrink-0 transition-transform duration-200 ${
                      isActive
                        ? 'text-white'
                        : 'text-[#4ADE80] group-hover:scale-110'
                    }`}
                  />
                  <span>{item.name}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-[#244B3F] p-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-2xl border border-transparent px-4 py-3 text-sm font-bold text-red-300 transition hover:border-red-400/25 hover:bg-red-500/15 hover:text-red-200"
        >
          <LogOut size={19} className="shrink-0" />
          Logout
        </button>
      </div>
    </aside>
  )
}