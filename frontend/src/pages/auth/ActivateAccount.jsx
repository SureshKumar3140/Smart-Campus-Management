import { useState, useRef, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { activateAccount } from '../../services/authService'
import {
  GraduationCap,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle,
  X,
} from 'lucide-react'

function ActivateAccount() {
  const navigate = useNavigate()

  const [token, setToken] = useState(
    new URLSearchParams(window.location.search).get('token') || ''
  )
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Cursor-tracking spotlight for deep forest-pine header
  const headerRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 70, y: 30, active: false })

  const handleHeaderMouseMove = (e) => {
    if (!headerRef.current) return
    const rect = headerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const hasMinLength = password.length >= 8
  const passwordsMatch = Boolean(password && password === confirmPassword)
  const hasToken = Boolean(token.trim())

  const readinessSteps = useMemo(() => {
    let filled = 0
    if (hasToken) filled += 1
    if (hasMinLength) filled += 1
    if (passwordsMatch) filled += 1
    if (password.length >= 12) filled += 1
    return filled
  }, [hasToken, hasMinLength, passwordsMatch, password.length])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setLoading(true)

      await activateAccount({
        token: token.trim(),
        password,
      })

      alert('Account activated successfully. Please log in.')
      navigate('/login')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Account activation failed. Please check your token.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F2F6F4] px-4 py-10">
      {/* Subtle Ambient Background Orbs */}
      <div className="pointer-events-none fixed -left-32 -top-32 h-96 w-96 rounded-full bg-[#D1FAE5]/75 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-36 -right-24 h-96 w-96 rounded-full bg-[#BBF7D0]/60 blur-3xl" />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white bg-white shadow-[0_24px_64px_-16px_rgba(10,23,20,0.18)]">
        {/* Deep Forest Pine Header matching Login, Dashboard, Application & ChangePassword */}
        <div
          ref={headerRef}
          onMouseMove={handleHeaderMouseMove}
          onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
          className="relative overflow-hidden bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] px-7 py-8 text-center text-white"
        >
          {/* Cursor-Tracking Multi-Hue Glow */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(360px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.25), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
            }}
          />
          <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-[#22C55E]/20 blur-3xl" />

          <div className="relative z-10 flex flex-col items-center">
            <div className="mb-3.5 flex h-15 w-15 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4ADE80] via-[#22C55E] to-[#16A34A] text-white shadow-lg shadow-[#22C55E]/35 transition-transform duration-300 hover:rotate-6 hover:scale-110">
              <GraduationCap size={32} strokeWidth={2} />
            </div>

            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#86EFAC]">
              <Sparkles size={11} className="animate-pulse" />
              Account Onboarding
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Activate Your Account
            </h1>

            <p className="mt-1.5 text-sm text-[#A7BDB5]">
              Set your password to access the Smart Campus portal.
            </p>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-7 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Activation Token */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wide text-[#163029]">
                  Activation Token
                </label>
                {hasToken && (
                  <span className="rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                    Token Ready
                  </span>
                )}
              </div>

              <div className="group relative">
                <KeyRound
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-3.5 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
                />

                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Enter your activation token"
                  required
                  className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-3 pl-10 pr-10 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
                />

                {token && (
                  <button
                    type="button"
                    onClick={() => setToken('')}
                    aria-label="Clear activation token"
                    className="absolute right-3 top-3 rounded-xl p-0.5 text-[#697D76] transition hover:bg-[#DCFCE7] hover:text-[#0A1714]"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                New Password
              </label>

              <div className="group relative">
                <Lock
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-3.5 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  required
                  minLength={8}
                  maxLength={128}
                  className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-3 pl-10 pr-11 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#22C55E] focus:bg-white focus:ring-4 focus:ring-[#22C55E]/20"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-3 rounded-xl p-0.5 text-[#697D76] transition hover:bg-[#DCFCE7] hover:text-[#15803D]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Interactive Strength / Readiness Segments */}
              {password.length > 0 && (
                <div className="mt-2.5 flex gap-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                        readinessSteps >= step
                          ? 'bg-gradient-to-r from-[#4ADE80] to-[#16A34A]'
                          : 'bg-[#E7EFEA]'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
                Confirm Password
              </label>

              <div className="group relative">
                <Lock
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-3.5 text-[#697D76] transition-colors group-focus-within:text-[#16A34A]"
                />

                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  maxLength={128}
                  className="w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-3 pl-10 pr-11 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all focus:border-[#84CC16] focus:bg-white focus:ring-4 focus:ring-[#84CC16]/20"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={
                    showConfirm ? 'Hide confirm password' : 'Show confirm password'
                  }
                  className="absolute right-3 top-3 rounded-xl p-0.5 text-[#697D76] transition hover:bg-[#DCFCE7] hover:text-[#15803D]"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Live Checklist Feedback */}
            {(password || confirmPassword) && (
              <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-3.5 text-xs font-medium">
                <div className="space-y-1.5">
                  <div
                    className={`flex items-center gap-2 rounded-lg px-2 py-1 transition-colors ${
                      hasMinLength
                        ? 'bg-[#DCFCE7]/70 font-bold text-[#15803D]'
                        : 'text-[#5F706A]'
                    }`}
                  >
                    <CheckCircle
                      size={14}
                      className={
                        hasMinLength ? 'text-[#16A34A]' : 'text-[#94A8A1]'
                      }
                    />
                    At least 8 characters
                  </div>

                  <div
                    className={`flex items-center gap-2 rounded-lg px-2 py-1 transition-colors ${
                      passwordsMatch
                        ? 'bg-[#DCFCE7]/70 font-bold text-[#15803D]'
                        : 'text-[#5F706A]'
                    }`}
                  >
                    <CheckCircle
                      size={14}
                      className={
                        passwordsMatch ? 'text-[#16A34A]' : 'text-[#94A8A1]'
                      }
                    />
                    Passwords match
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-600"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] py-3.5 text-sm font-bold text-white shadow-[0_10px_26px_rgba(22,163,74,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] hover:shadow-[0_14px_32px_rgba(34,197,94,0.48)] active:translate-y-0 focus:outline-none focus:ring-4 focus:ring-[#22C55E]/35 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Activating Account...' : 'Activate Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#5F706A]">
            Already activated?{' '}
            <Link
              to="/login"
              className="font-bold text-[#16A34A] transition hover:text-[#15803D] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default ActivateAccount