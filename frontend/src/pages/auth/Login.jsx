import { useState, useRef, useEffect } from 'react'
import { Navigate, useNavigate, Link } from 'react-router-dom'
import {
  GraduationCap,
  ShieldCheck,
  Users,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ArrowRight,
  BookOpen,
  Network,
  TrendingUp,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  KeyRound,
  UserCheck,
  HelpCircle,
  RotateCcw,
  ChevronRight,
  Play,
  Pause,
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'

const REMEMBERED_EMAIL_KEY = 'smart_campus_remembered_email'

const roles = [
  {
    name: 'Admin',
    icon: ShieldCheck,
    badge: 'Administration Workspace',
    summary: 'Manage admissions, academics, buildings, timetables, and campus operations.',
    highlights: ['Admissions', 'Timetables', 'Campus Ops'],
    featureIndex: 2,
  },
  {
    name: 'Student',
    icon: GraduationCap,
    badge: 'Student Learning Hub',
    summary: 'Check attendance, courses, exams, campus routes, and resource bookings.',
    highlights: ['Courses', 'Attendance', 'Bookings'],
    featureIndex: 0,
  },
  {
    name: 'Faculty',
    icon: Users,
    badge: 'Faculty Academic Portal',
    summary: 'View assigned courses, mark attendance, track schedules, and support students.',
    highlights: ['Classes', 'Grading & Roster', 'Schedules'],
    featureIndex: 1,
  },
]

const features = [
  {
    title: 'Learn',
    description: 'Access academic resources',
    detail: 'Browse courses, timetables, exam schedules, and study materials in one organized hub.',
    icon: BookOpen,
  },
  {
    title: 'Connect',
    description: 'Stay connected with campus',
    detail: 'Receive instant campus notifications, navigate buildings, and book shared resources.',
    icon: Network,
  },
  {
    title: 'Grow',
    description: 'Track your progress',
    detail: 'Monitor attendance, academic milestones, and streamlined workflows across every semester.',
    icon: TrendingUp,
  },
]

function getPasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: '' }
  let score = 0
  if (pwd.length >= 6) score += 1
  if (pwd.length >= 10) score += 1
  if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score += 1
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1

  if (score <= 1) return { score: 1, label: 'Fair' }
  if (score <= 3) return { score: 3, label: 'Good' }
  return { score: 4, label: 'Strong' }
}

function Login() {
  const navigate = useNavigate()
  const { login, logout, user, loading, isAuthenticated } = useAuth()

  const [selectedRole, setSelectedRole] = useState('Admin')
  const [activeFeature, setActiveFeature] = useState(0)
  const [autoCycleFeatures, setAutoCycleFeatures] = useState(false)
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) || ''
    } catch {
      return ''
    }
  })
  const [rememberEmail, setRememberEmail] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY))
    } catch {
      return false
    }
  })
  const [copiedEmail, setCopiedEmail] = useState(false)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [showSignInHelp, setShowSignInHelp] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [imgError, setImgError] = useState(false)

  // Mouse spotlight coordinates for left pine panel
  const leftPanelRef = useRef(null)
  const roleButtonRefs = useRef([])
  const [spotlight, setSpotlight] = useState({ x: 50, y: 30, active: false })

  const selectedIndex = roles.findIndex((r) => r.name === selectedRole)
  const currentRoleObj = roles[selectedIndex] || roles[0]
  const currentFeatureObj = features[activeFeature] || features[0]

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const passwordStrength = getPasswordStrength(password)
  const hasAnyInput = Boolean(email || password)

  useEffect(() => {
    setActiveFeature(currentRoleObj.featureIndex)
  }, [currentRoleObj.featureIndex])

  useEffect(() => {
    if (!autoCycleFeatures) return undefined
    const timer = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length)
    }, 3200)
    return () => clearInterval(timer)
  }, [autoCycleFeatures])

  useEffect(() => {
    if (!showSignInHelp) return undefined
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setShowSignInHelp(false)
      }
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [showSignInHelp])

  useEffect(() => {
    try {
      if (rememberEmail && email.trim()) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim())
      } else if (!rememberEmail) {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY)
      }
    } catch {
      // Ignore storage access errors
    }
  }, [rememberEmail, email])

  const handleCopyEmail = async () => {
    if (!email.trim() || !navigator.clipboard) return
    try {
      await navigator.clipboard.writeText(email.trim())
      setCopiedEmail(true)
      setTimeout(() => setCopiedEmail(false), 1600)
    } catch {
      // Ignore clipboard permission errors
    }
  }

  const handleClearForm = () => {
    setEmail('')
    setPassword('')
    setError('')
    try {
      if (!rememberEmail) {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY)
      }
    } catch {
      // Ignore storage access errors
    }
  }

  const handleNextFeature = () => {
    setActiveFeature((prev) => (prev + 1) % features.length)
  }

  const handleMouseMove = (e) => {
    if (!leftPanelRef.current) return
    const rect = leftPanelRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const handleKeyDown = (e) => {
    if (e.getModifierState) {
      setCapsLockOn(e.getModifierState('CapsLock'))
    }
  }

  const handleRoleSelect = (roleName, index) => {
    setSelectedRole(roleName)
    setError('')
    roleButtonRefs.current[index]?.focus()
  }

  const handleRoleKeyDown = (e, index) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      const nextIndex = (index + 1) % roles.length
      handleRoleSelect(roles[nextIndex].name, nextIndex)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      const prevIndex = (index - 1 + roles.length) % roles.length
      handleRoleSelect(roles[prevIndex].name, prevIndex)
    }
  }

  const redirectByRole = (role) => {
    if (role === 'Admin') return '/admin'
    if (role === 'Student') return '/student'
    if (role === 'Faculty') return '/faculty'
    return '/login'
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E8F5EE]">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#16A34A] border-t-transparent" />
      </div>
    )
  }

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={
          user.must_change_password
            ? '/change-password'
            : redirectByRole(user.role)
        }
        replace
      />
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('Please enter your email and password.')
      return
    }

    setSubmitting(true)

    try {
      const loggedInUser = await login(trimmedEmail, password)

      if (loggedInUser.role !== selectedRole) {
        logout()
        setError(
          `These credentials belong to the ${loggedInUser.role} account. Please select the correct role.`
        )
        return
      }

      if (loggedInUser.must_change_password) {
        navigate('/change-password', { replace: true })
        return
      }

      navigate(redirectByRole(loggedInUser.role), { replace: true })
    } catch (err) {
      const message = err.response?.data?.detail
      setError(
        typeof message === 'string'
          ? message
          : 'Unable to login. Please check your credentials and try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#E8F5EE] px-4 py-8 sm:px-8">
      {/* Soft Ambient Background Orbs */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#BBF7D0]/80 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-36 -right-24 h-96 w-96 rounded-full bg-[#A7F3D0]/70 blur-3xl" />

      {/* Main Split Container */}
      <section className="relative grid w-full max-w-[1120px] overflow-hidden rounded-[28px] border border-white/90 bg-white shadow-[0_24px_70px_-18px_rgba(22,66,56,0.18)] md:min-h-[680px] md:grid-cols-12">
        {/* LEFT PANEL: Slightly Lighter Pine-Forest Auth Surface */}
        <div
          ref={leftPanelRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
          className="relative flex flex-col justify-center overflow-hidden bg-gradient-to-br from-[#1F4238] via-[#163129] to-[#0E201B] px-6 py-10 text-white sm:px-11 lg:px-12 md:col-span-6"
        >
          {/* Cursor-Tracking Interactive Spotlight */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(74, 222, 128, 0.18), transparent 70%)`,
            }}
          />

          {/* Ambient Corner Glows */}
          <div className="pointer-events-none absolute -left-16 -top-16 h-60 w-60 rounded-full bg-[#34D399]/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-0 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-3xl" />

          <div className="relative z-10 mx-auto w-full max-w-[415px]">
            {/* Brand Logo + Sign-in Tip Toggle */}
            <div className="mb-7 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="group flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#34D399] to-[#16A34A] text-white shadow-lg shadow-[#16A34A]/30 transition-all duration-300 hover:scale-105 hover:rotate-3 motion-reduce:transition-none">
                  <GraduationCap size={24} />
                </div>

                <div>
                  <h1 className="text-xl font-bold tracking-tight text-white">
                    Smart Campus
                  </h1>
                  <p className="text-[10px] font-medium tracking-[0.2em] text-[#A7BEB5]">
                    LEARN · CONNECT · GROW
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowSignInHelp((prev) => !prev)}
                aria-expanded={showSignInHelp}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#D1E3DC] transition hover:border-[#4ADE80]/50 hover:bg-white/15 hover:text-white"
              >
                <HelpCircle size={13} className="text-[#A7F3D0]" />
                <span>Sign-in help</span>
              </button>
            </div>

            {/* Expandable Sign-in Help Drawer */}
            {showSignInHelp && (
              <div className="mb-5 rounded-2xl border border-[#4ADE80]/25 bg-[#0B1915]/85 p-3.5 text-[11px] leading-5 text-[#C7D8D1] backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#A7F3D0]">
                    Quick tips before signing in
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowSignInHelp(false)}
                    aria-label="Close sign-in help"
                    className="rounded p-0.5 text-[#A7BEB5] transition hover:bg-white/10 hover:text-white"
                  >
                    <X size={13} />
                  </button>
                </div>
                <p className="mt-1">
                  Select the role matching your account ({selectedRole} routes to{' '}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[10px] text-[#A7F3D0]">
                    {redirectByRole(selectedRole)}
                  </code>
                  ). Accounts flagged for a password reset redirect automatically to{' '}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[10px] text-[#A7F3D0]">
                    /change-password
                  </code>
                  .
                </p>
              </div>
            )}

            {/* Heading */}
            <div className="mb-5">
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#4ADE80]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A7F3D0]">
                <Sparkles size={13} className="animate-pulse motion-reduce:animate-none" />
                Welcome back
              </p>

              <h2 className="text-[30px] font-bold tracking-tight text-white sm:text-[32px]">
                Sign in to continue
              </h2>

              <p className="mt-1.5 text-sm text-[#B7CCC4]">
                Your campus experience starts here.
              </p>
            </div>

            {/* Interactive Role Selector with Sliding Pill */}
            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between">
                <p
                  id="role-selector-label"
                  className="text-xs font-semibold uppercase tracking-wider text-[#D1E3DC]"
                >
                  Continue as
                </p>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-medium text-[#A7F3D0] transition-all">
                  {selectedRole} Mode
                </span>
              </div>

              <div
                role="tablist"
                aria-labelledby="role-selector-label"
                className="relative grid grid-cols-3 rounded-2xl border border-white/15 bg-[#0B1915]/85 p-1.5 shadow-inner backdrop-blur-sm"
              >
                {/* Animated Sliding Background Pill */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1.5 top-1.5 w-[calc(33.333%-4px)] rounded-xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] shadow-[0_6px_18px_rgba(34,197,94,0.4)] transition-transform duration-300 ease-out motion-reduce:transition-none"
                  style={{
                    transform: `translateX(calc(${selectedIndex * 100}% + ${selectedIndex * 4}px))`,
                  }}
                />

                {roles.map(({ name, icon: Icon }, idx) => {
                  const active = selectedRole === name
                  return (
                    <button
                      key={name}
                      ref={(el) => {
                        roleButtonRefs.current[idx] = el
                      }}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      tabIndex={active ? 0 : -1}
                      onClick={() => handleRoleSelect(name, idx)}
                      onKeyDown={(e) => handleRoleKeyDown(e, idx)}
                      className={`relative z-10 flex flex-col items-center gap-1.5 rounded-xl py-2.5 transition-all duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A7F3D0] motion-reduce:transition-none ${
                        active
                          ? 'text-white'
                          : 'text-[#A7BEB5] hover:text-white'
                      }`}
                    >
                      <Icon
                        size={19}
                        className={`transition-transform duration-300 motion-reduce:transition-none ${
                          active ? 'scale-110' : ''
                        }`}
                      />
                      <span className="text-xs font-semibold">{name}</span>
                    </button>
                  )
                })}
              </div>

              {/* Role Context Note & Capability Tags */}
              <p className="mt-2 text-[11px] leading-4 text-[#A7BEB5]">
                {currentRoleObj.summary}
              </p>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {currentRoleObj.highlights.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#4ADE80]/20 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-[#C7E6D8]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="login-email"
                    className="text-xs font-semibold tracking-wide text-[#D1E3DC]"
                  >
                    Email address
                  </label>
                  <div className="flex items-center gap-2">
                    {isEmailValid && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A7F3D0]">
                        <CheckCircle2 size={12} /> Valid format
                      </span>
                    )}
                    {email.trim() && (
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[#B7CCC4] transition hover:bg-white/10 hover:text-white"
                      >
                        {copiedEmail ? (
                          <>
                            <Check size={11} className="text-[#4ADE80]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy size={11} /> Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="group relative">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#647B73] transition-colors duration-200 group-focus-within:text-[#16A34A]"
                  />

                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="you@example.com"
                    autoComplete="username"
                    required
                    className="w-full rounded-xl border border-white/20 bg-white py-3.5 pl-11 pr-10 text-sm font-medium text-[#0E201B] shadow-[0_8px_24px_rgba(22,163,74,0.12)] outline-none transition-all duration-200 placeholder:text-[#8FA39C] focus:border-[#34D399] focus:ring-4 focus:ring-[#34D399]/35"
                  />

                  {email && (
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('')
                        if (error) setError('')
                      }}
                      aria-label="Clear email"
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#647B73] transition hover:bg-[#F0FDF4] hover:text-[#0E201B]"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-semibold tracking-wide text-[#D1E3DC]"
                  >
                    Password
                  </label>
                  <div className="flex items-center gap-2">
                    {capsLockOn && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                        <AlertCircle size={12} /> Caps Lock is on
                      </span>
                    )}
                    {passwordStrength.label && (
                      <span className="text-[11px] font-medium text-[#A7F3D0]">
                        {passwordStrength.label}
                      </span>
                    )}
                  </div>
                </div>

                <div className="group relative">
                  <LockKeyhole
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#647B73] transition-colors duration-200 group-focus-within:text-[#16A34A]"
                  />

                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (error) setError('')
                    }}
                    onKeyDown={handleKeyDown}
                    onKeyUp={handleKeyDown}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-white/20 bg-white py-3.5 pl-11 pr-12 text-sm font-medium text-[#0E201B] shadow-[0_8px_24px_rgba(22,163,74,0.12)] outline-none transition-all duration-200 placeholder:text-[#8FA39C] focus:border-[#34D399] focus:ring-4 focus:ring-[#34D399]/35"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#647B73] transition-colors hover:bg-[#F0FDF4] hover:text-[#16A34A]"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {/* Password Meter */}
                {password.length > 0 && (
                  <div className="mt-2 flex gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                          passwordStrength.score >= step
                            ? 'bg-[#4ADE80]'
                            : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Remember Email + Keyboard / Clear Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C7D8D1] select-none">
                  <input
                    type="checkbox"
                    checked={rememberEmail}
                    onChange={(e) => setRememberEmail(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-white/30 bg-white/10 text-[#22C55E] accent-[#22C55E] focus:ring-2 focus:ring-[#4ADE80]/40"
                  />
                  <span>Remember my email</span>
                </label>

                <div className="flex items-center gap-3">
                  {hasAnyInput && (
                    <button
                      type="button"
                      onClick={handleClearForm}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B7CCC4] transition hover:text-white"
                    >
                      <RotateCcw size={11} />
                      <span>Clear</span>
                    </button>
                  )}
                  <span className="text-[11px] text-[#94ACA3]">
                    Use ← / → to switch role
                  </span>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-400/35 bg-red-950/75 px-4 py-3 text-xs leading-5 text-red-100"
                >
                  {error}
                </div>
              )}

              {/* Sign in Button */}
              <button
                type="submit"
                disabled={submitting}
                className="group mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] py-3.5 text-sm font-semibold text-white shadow-[0_10px_26px_rgba(22,163,74,0.32)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] hover:shadow-[0_14px_32px_rgba(34,197,94,0.45)] active:translate-y-0 focus:outline-none focus:ring-4 focus:ring-[#4ADE80]/35 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>
                  {submitting ? 'Signing in...' : `Sign in as ${selectedRole}`}
                </span>

                {!submitting && (
                  <ArrowRight
                    size={18}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            {/* Admission Divider & Link */}
            <div className="mt-6">
              <div className="mb-3.5 flex items-center gap-3">
                <div className="h-px flex-1 border-t border-dashed border-white/20" />
                <span className="text-[11px] font-medium text-[#A7BEB5]">
                  New to Smart Campus?
                </span>
                <div className="h-px flex-1 border-t border-dashed border-white/20" />
              </div>

              <Link
                to="/apply"
                className="group flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 py-3 text-xs font-semibold text-white transition-all duration-200 hover:border-[#4ADE80]/70 hover:bg-white/15"
              >
                <span>Apply for admission</span>
                <ArrowRight
                  size={15}
                  className="text-[#A7F3D0] transition-transform duration-200 group-hover:translate-x-1"
                />
              </Link>

              {/* Helpful Account Links */}
              <div className="mt-3.5 flex items-center justify-center gap-4 text-[11px] text-[#B7CCC4]">
                <Link
                  to="/activate-account"
                  className="inline-flex items-center gap-1 transition hover:text-[#A7F3D0]"
                >
                  <UserCheck size={12} />
                  <span>Activate account</span>
                </Link>
                <span className="text-white/25">•</span>
                <Link
                  to="/change-password"
                  className="inline-flex items-center gap-1 transition hover:text-[#A7F3D0]"
                >
                  <KeyRound size={12} />
                  <span>Change password</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Crisp White & Soft Mint Editorial Showcase */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-b from-white via-[#FCFDFC] to-[#F4FBF7] px-6 py-10 sm:px-10 lg:px-12 md:col-span-6">
          {/* Botanical / Geometric Accents */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 140"
            className="pointer-events-none absolute left-4 top-0 h-24 w-32 opacity-90"
            fill="none"
          >
            <path
              d="M36 0C36 38 64 66 98 74C86 42 64 16 36 0Z"
              fill="#22C55E"
            />
            <path
              d="M12 0C14 34 32 62 58 76C48 44 32 18 12 0Z"
              fill="#163129"
            />
          </svg>

          <div className="pointer-events-none absolute -bottom-28 -right-24 h-72 w-72 rounded-full bg-[#DCFCE7]/85" />

          {/* Welcome Text & Live Role Indicator */}
          <div className="relative z-10 mt-6 sm:mt-8">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-semibold text-[#15803D]">
                <Sparkles size={14} />
                Your campus, connected
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8EAE1] bg-white px-3 py-1.5 text-[11px] font-medium text-[#4B5F58] shadow-2xs transition-all">
                <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                {currentRoleObj.badge}
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8EAE1] bg-[#F8FCF9] px-2.5 py-1.5 text-[11px] font-medium text-[#3F6254]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                Portal ready
              </div>
            </div>

            <h2 className="mt-5 text-3xl font-extrabold leading-[1.16] tracking-tight text-[#0E201B] sm:text-4xl">
              A place to learn.
              <br />
              A space to{' '}
              <span className="bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#34D399] bg-clip-text text-transparent">
                grow.
              </span>
            </h2>

            <p className="mt-3.5 max-w-[400px] text-sm leading-7 text-[#52655E]">
              Bringing students, faculty and administration together for a smarter campus experience.
            </p>
          </div>

          {/* Campus Illustration with Interactive Hover Lift */}
          <div className="relative z-10 flex flex-1 items-center justify-center py-4">
            <div className="group relative flex items-center justify-center">
              <div className="pointer-events-none absolute h-56 w-56 rounded-full bg-[#34D399]/15 blur-2xl transition-all duration-500 group-hover:scale-125 group-hover:bg-[#34D399]/25 motion-reduce:transition-none" />
              {!imgError ? (
                <img
                  src="/image.png"
                  alt="Illustration of a university campus with books and graduation elements"
                  onError={() => setImgError(true)}
                  className="relative max-h-[280px] w-full max-w-[420px] object-contain transition-all duration-500 group-hover:-translate-y-1.5 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              ) : (
                <div className="relative flex h-[220px] w-full max-w-[380px] flex-col items-center justify-center rounded-3xl border border-dashed border-[#6EE7B7] bg-[#ECFDF5]/80 px-6 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D1FAE5] text-[#15803D]">
                    <GraduationCap size={24} />
                  </div>
                  <p className="text-sm font-bold text-[#0E201B]">
                    Smart Campus Hub
                  </p>
                  <p className="mt-1 text-xs text-[#52655E]">
                    Bringing students, faculty, and administration together.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Active Pillar Caption + Interactive Feature Cards */}
          <div className="relative z-10 space-y-2.5 pb-1">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#DCEAE3] bg-white/90 px-3.5 py-2 text-[11px] leading-4 text-[#4B5F58]">
              <p>
                <span className="font-bold text-[#15803D]">{currentFeatureObj.title}:</span>{' '}
                {currentFeatureObj.detail}
              </p>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setAutoCycleFeatures((prev) => !prev)}
                  aria-pressed={autoCycleFeatures}
                  title={autoCycleFeatures ? 'Pause feature cycle' : 'Auto-cycle features'}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                    autoCycleFeatures
                      ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#15803D]'
                      : 'border-[#DCEAE3] bg-[#F8FCF9] text-[#52655E] hover:border-[#6EE7B7] hover:text-[#15803D]'
                  }`}
                >
                  {autoCycleFeatures ? <Pause size={11} /> : <Play size={11} />}
                  <span className="hidden sm:inline">{autoCycleFeatures ? 'Auto' : 'Cycle'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextFeature}
                  aria-label="Next feature highlight"
                  className="inline-flex items-center gap-0.5 rounded-lg border border-[#DCEAE3] bg-[#F8FCF9] px-2 py-1 text-[10px] font-medium text-[#15803D] transition hover:border-[#6EE7B7] hover:bg-[#ECFDF5]"
                >
                  <span>Next</span>
                  <ChevronRight size={12} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {features.map(({ title, description, icon: Icon }, idx) => {
                const isHighlighted = activeFeature === idx
                return (
                  <button
                    key={title}
                    type="button"
                    onMouseEnter={() => setActiveFeature(idx)}
                    onClick={() => setActiveFeature(idx)}
                    className={`group rounded-2xl border p-3.5 text-left transition-all duration-300 motion-reduce:transition-none ${
                      isHighlighted
                        ? '-translate-y-1 border-[#6EE7B7] bg-white shadow-[0_10px_26px_rgba(22,163,74,0.14)]'
                        : 'border-[#DCEAE3] bg-white/80 hover:-translate-y-0.5 hover:border-[#6EE7B7] hover:bg-white'
                    }`}
                  >
                    <div
                      className={`mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-300 motion-reduce:transition-none ${
                        isHighlighted
                          ? 'bg-[#16A34A] text-white shadow-[0_4px_14px_rgba(22,163,74,0.3)]'
                          : 'bg-[#DCFCE7] text-[#16A34A] group-hover:bg-[#16A34A] group-hover:text-white'
                      }`}
                    >
                      <Icon size={18} />
                    </div>

                    <h3 className="text-xs font-bold text-[#0E201B]">
                      {title}
                    </h3>

                    <p className="mt-1 text-[10px] leading-4 text-[#5F736B]">
                      {description}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <p className="mt-4 text-[11px] tracking-wide text-[#5E746C]">
        © 2026 Smart Campus Management System
      </p>
    </main>
  )
}

export default Login