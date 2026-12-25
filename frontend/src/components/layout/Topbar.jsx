import { useEffect, useState } from 'react'
import { Search, Bell, Menu, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import notificationService from '../../services/notificationService'

function Topbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [unreadCount, setUnreadCount] = useState(0)

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const fetchUnreadCount = async () => {
    try {
      const response = await notificationService.getMyNotifications()
      const data = response.data

      setUnreadCount(
        data.unread_count ??
          data.notifications?.filter((notification) => !notification.is_read).length ??
          0
      )
    } catch (error) {
      console.error('Failed to fetch notification count:', error)
    }
  }

  useEffect(() => {
    fetchUnreadCount()

    const interval = setInterval(fetchUnreadCount, 60000)

    return () => clearInterval(interval)
  }, [])

  const initials = user?.email
    ? user.email.substring(0, 2).toUpperCase()
    : 'AD'

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#E2EBE7] bg-white/95 px-5 shadow-[0_4px_20px_-8px_rgba(10,23,20,0.08)] backdrop-blur-md sm:px-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#163029] via-[#22C55E] to-[#14B8A6]" />

      {/* Left section */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="Open menu"
          className="rounded-xl border border-transparent p-2 text-[#52635D] transition hover:border-[#CBE6D8] hover:bg-[#F0FDF4] hover:text-[#15803D] lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-[#0A1714]">
            Dashboard
          </h2>
          <p className="text-sm font-medium text-[#5F706A]">
            Welcome back, Administrator
          </p>
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-3 sm:gap-5">
        {/* Search */}
        <div className="group hidden items-center gap-2 rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] px-3.5 py-2 transition-all duration-200 focus-within:border-[#22C55E] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#22C55E]/20 md:flex">
          <Search
            size={18}
            className="text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
          />
          <input
            type="text"
            placeholder="Search anything..."
            className="w-48 bg-transparent text-sm font-medium text-[#0A1714] outline-none placeholder:text-[#8FA39C]"
          />
          <span className="rounded-lg border border-[#CBE6D8] bg-white px-1.5 py-0.5 font-mono text-xs font-bold text-[#15803D]">
            /
          </span>
        </div>

        {/* Notifications */}
        <button
          type="button"
          onClick={() => navigate('/admin/notifications')}
          title={
            unreadCount > 0
              ? `${unreadCount} unread notifications`
              : 'Notifications'
          }
          className="relative rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-2.5 text-[#52635D] transition-all hover:-translate-y-0.5 hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]"
        >
          <Bell size={21} />

          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-1 text-[10px] font-extrabold text-white shadow-[0_4px_10px_rgba(22,163,74,0.35)] ring-2 ring-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {/* Profile */}
        <div className="flex items-center gap-2.5 border-l border-[#E2EBE7] pl-3 sm:gap-3 sm:pl-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#86EFAC] bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-sm font-extrabold text-[#15803D] shadow-2xs">
            {initials}
          </div>

          <div className="hidden text-left sm:block">
            <p className="max-w-36 truncate text-sm font-bold text-[#0A1714]">
              {user?.email || 'Administrator'}
            </p>
            <p className="text-xs font-semibold text-[#15803D]">
              {user?.role || 'Admin'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="rounded-xl p-2 text-[#52635D] transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  )
}

export default Topbar