import { useEffect, useRef, useState } from 'react'
import {
  User,
  Mail,
  Phone,
  BriefcaseBusiness,
  Building2,
  Hash,
  RefreshCw,
  AlertCircle,
  Sparkles,
} from 'lucide-react'
import api from '../../services/api'

export default function FacultyProfile() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const heroRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 75, y: 30, active: false })

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const fetchProfile = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get('/faculty/me')
      setProfile(response.data)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load your faculty profile.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfile()
  }, [])

  const fullName = profile
    ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
    : ''

  const details = profile
    ? [
        { label: 'Employee ID', value: profile.employee_id, icon: Hash },
        { label: 'Email Address', value: profile.email, icon: Mail },
        { label: 'Phone Number', value: profile.phone, icon: Phone },
        {
          label: 'Designation',
          value: profile.designation,
          icon: BriefcaseBusiness,
        },
        {
          label: 'Department',
          value: profile.department_name,
          icon: Building2,
        },
      ]
    : []

  return (
    <div className="space-y-6">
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

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={12} className="animate-pulse" />
              Faculty Directory Record
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
              My Profile
            </h1>
            <p className="mt-1 text-sm text-[#A7BDB5]">
              View your faculty account and professional information.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchProfile}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2D5A4C] bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/15 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={`text-[#86EFAC] ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-[#CBE6D8] bg-white py-20 text-center text-sm font-bold text-[#163029] shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          Loading profile...
        </div>
      ) : profile ? (
        <>
          <div className="relative overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#14B8A6]" />
            <div className="mt-1 flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] text-[#15803D] shadow-[0_8px_20px_rgba(34,197,94,0.16)]">
                <User size={38} />
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-[#0A1714]">
                  {fullName || 'Faculty Member'}
                </h2>
                <p className="mt-1 text-sm font-medium text-[#5F706A]">
                  {profile.designation || 'Faculty'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#15803D]">
                    Faculty
                  </span>
                  {profile.employee_id && (
                    <span className="rounded-full border border-[#E2EBE7] bg-[#F8FBF9] px-3 py-1 text-xs font-bold text-[#163029]">
                      {profile.employee_id}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-[#E2EBE7] bg-white p-6 shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
            <h3 className="text-lg font-extrabold text-[#0A1714]">
              Professional Information
            </h3>
            <p className="mt-1 text-sm text-[#5F706A]">
              Information registered with the university.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {details.map((item) => {
                const Icon = item.icon

                return (
                  <div
                    key={item.label}
                    className="flex items-start gap-3.5 rounded-2xl border border-[#E7EFEA] bg-[#F8FBF9]/75 p-4 transition-colors hover:border-[#BBF7D0] hover:bg-[#F0FDF4]/50"
                  >
                    <div className="rounded-2xl bg-[#DCFCE7] p-2.5 text-[#15803D]">
                      <Icon size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#697D76]">
                        {item.label}
                      </p>
                      <p className="mt-1 break-words text-sm font-bold text-[#0A1714]">
                        {item.value || 'Not provided'}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-3xl border border-[#E2EBE7] bg-white py-16 text-center shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
          <User size={32} className="mx-auto text-[#86EFAC]" />
          <p className="mt-3 font-extrabold text-[#0A1714]">
            Profile information unavailable
          </p>
          <p className="mt-1 text-sm text-[#5F706A]">
            Please refresh or contact the administrator.
          </p>
          <button
            type="button"
            onClick={fetchProfile}
            className="mt-4 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[0_6px_16px_rgba(22,163,74,0.28)] transition hover:from-[#4ADE80] hover:to-[#22C55E]"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  )
}