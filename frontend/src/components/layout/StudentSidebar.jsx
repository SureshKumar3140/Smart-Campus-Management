import { useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  UserRound,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Package,
  Bell,
  GraduationCap,
  ChevronRight,
  MapPinned,
} from 'lucide-react'

const menuGroups = [
  {
    title: 'OVERVIEW',
    items: [
      { name: 'Dashboard', path: '/student', icon: LayoutDashboard },
      { name: 'My Profile', path: '/student/profile', icon: UserRound },
    ],
  },
  {
    title: 'ACADEMICS',
    items: [
      { name: 'My Courses', path: '/student/courses', icon: BookOpen },
      { name: 'Timetable', path: '/student/timetable', icon: CalendarDays },
      { name: 'Attendance', path: '/student/attendance', icon: ClipboardCheck },
      { name: 'Examinations', path: '/student/examinations', icon: FileText },
    ],
  },
  {
    title: 'CAMPUS',
    items: [
      { name: 'Resource Booking', path: '/student/resources', icon: Package },
      { name: 'Campus Navigation', path: '/student/navigation', icon: MapPinned },
      { name: 'Notifications', path: '/student/notifications', icon: Bell },
    ],
  },
]

function StudentSidebar() {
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
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-[#E2EBE7] bg-white shadow-[8px_0_28px_-12px_rgba(10,23,20,0.08)]">
      {/* Logo */}
      <div
        ref={brandRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
        className="relative flex h-20 items-center gap-3 overflow-hidden border-b border-[#244B3F] bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] px-6 text-white"
      >
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(240px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.25), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />
        <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#22C55E]/20 blur-2xl" />

        <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#4ADE80]/30 bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_18px_rgba(34,197,94,0.35)]">
          <GraduationCap size={22} />
        </div>

        <div className="relative z-10">
          <h1 className="text-lg font-extrabold tracking-tight text-white">
            SmartCampus
          </h1>
          <p className="text-xs font-semibold text-[#86EFAC]">
            Student Portal
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
        {menuGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-2.5 px-3 text-[11px] font-bold tracking-wider text-[#697D76]">
              {group.title}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/student'}
                    className={({ isActive }) =>
                      `group flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-bold transition-all duration-200 ${
                        isActive
                          ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_18px_rgba(22,163,74,0.28)]'
                          : 'text-[#52635D] hover:bg-[#F0FDF4] hover:text-[#0A1714]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <div className="flex items-center gap-3">
                          <Icon
                            size={19}
                            className={`shrink-0 transition-transform duration-200 ${
                              isActive
                                ? 'text-white'
                                : 'text-[#16A34A] group-hover:scale-110'
                            }`}
                          />
                          <span>{item.name}</span>
                        </div>

                        {isActive && (
                          <ChevronRight size={16} className="text-white" />
                        )}
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-[#E7EFEA] bg-[#F8FBF9] p-4">
        <div className="rounded-2xl border border-[#BBF7D0] bg-gradient-to-br from-[#F0FDF4] to-[#F0FDFA] p-3.5">
          <p className="text-sm font-extrabold text-[#163029]">
            Student Portal
          </p>
          <p className="mt-0.5 text-xs font-semibold text-[#15803D]">
            Your academic space
          </p>
        </div>
      </div>
    </aside>
  )
}

export default StudentSidebar