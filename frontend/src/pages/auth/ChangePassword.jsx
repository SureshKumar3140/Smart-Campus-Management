import { useState, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle,
  Sparkles,
  KeyRound,
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'
import { changePassword } from '../../services/authService'

// --------------------------------------------------
// REUSABLE PASSWORD INPUT
// Keep this OUTSIDE ChangePassword to preserve focus
// --------------------------------------------------

function PasswordInput({
  label,
  value,
  onChange,
  visible,
  setVisible,
  placeholder,
  autoComplete,
  accentRing = 'focus:border-[#22C55E] focus:ring-[#22C55E]/20',
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#163029]">
        {label}
      </label>

      <div className="group relative">
        <LockKeyhole
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#697D76] transition-colors duration-200 group-focus-within:text-[#16A34A]"
        />

        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
          className={`w-full rounded-2xl border border-[#CBE6D8] bg-[#F8FBF9] py-3 pl-11 pr-12 text-sm font-medium text-[#0A1714] placeholder-[#8FA39C] outline-none transition-all duration-200 focus:bg-white focus:ring-4 ${accentRing}`}
        />

        <button
          type="button"
          onClick={() => setVisible((previous) => !previous)}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-1 text-[#697D76] transition-colors hover:bg-[#DCFCE7] hover:text-[#15803D]"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  )
}

// --------------------------------------------------
// CHANGE PASSWORD PAGE
// --------------------------------------------------

function ChangePassword() {
  const navigate = useNavigate()
  const { user, token, updateUser } = useAuth()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Cursor-tracking spotlight for left forest-pine panel
  const panelRef = useRef(null)
  const [spotlight, setSpotlight] = useState({ x: 65, y: 35, active: false })

  const handlePanelMouseMove = (e) => {
    if (!panelRef.current) return
    const rect = panelRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpotlight({ x, y, active: true })
  }

  const hasMinLength = newPassword.length >= 8
  const passwordsMatch = Boolean(newPassword && newPassword === confirmPassword)
  const differentFromTemp = Boolean(newPassword && newPassword !== currentPassword)

  const readinessScore = useMemo(() => {
    let score = 0
    if (hasMinLength) score += 1
    if (passwordsMatch) score += 1
    if (differentFromTemp) score += 1
    if (newPassword.length >= 12) score += 1
    return score
  }, [hasMinLength, passwordsMatch, differentFromTemp, newPassword.length])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Please fill in all fields.')
      return
    }

    if (newPassword.length < 8) {
      setError('Your new password must contain at least 8 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation password do not match.')
      return
    }

    if (currentPassword === newPassword) {
      setError('Your new password must be different from the temporary password.')
      return
    }

    try {
      setSubmitting(true)

      await changePassword(
        {
          current_password: currentPassword,
          new_password: newPassword,
        },
        token
      )

      updateUser({
        must_change_password: false,
      })

      // Navigate according to the logged-in user's role
      if (user?.role === 'Faculty') {
        navigate('/faculty', { replace: true })
      } else {
        navigate('/student', { replace: true })
      }
    } catch (err) {
      const message = err.response?.data?.detail

      setError(
        typeof message === 'string'
          ? message
          : message?.message || 'Unable to change password. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#F2F6F4]">
      {/* Subtle Ambient Background Orbs */}
      <div className="pointer-events-none fixed -left-32 -top-32 h-96 w-96 rounded-full bg-[#D1FAE5]/70 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-36 -right-24 h-96 w-96 rounded-full bg-[#BBF7D0]/55 blur-3xl" />

      {/* Left Section — Deep Forest Pine Showcase */}
      <div
        ref={panelRef}
        onMouseMove={handlePanelMouseMove}
        onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
        className="relative hidden overflow-hidden bg-gradient-to-br from-[#163029] via-[#10241F] to-[#0A1714] p-12 text-white lg:flex lg:w-1/2 lg:flex-col lg:justify-between"
      >
        {/* Cursor-Tracking Multi-Hue Glow */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(440px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 197, 94, 0.24), rgba(20, 184, 166, 0.08) 45%, transparent 72%)`,
          }}
        />

        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#22C55E]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#84CC16]/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4ADE80] via-[#22C55E] to-[#16A34A] text-white shadow-lg shadow-[#22C55E]/35 transition-transform duration-300 hover:rotate-6 hover:scale-105">
            <GraduationCap size={26} strokeWidth={2} />
          </div>

          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white">
              SmartCampus
            </h1>
            <p className="text-[11px] font-medium tracking-[0.18em] text-[#94A8A1]">
              Campus Management System
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#4ADE80]/30 bg-[#22C55E]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-[#86EFAC]">
            <Sparkles size={13} className="animate-pulse" />
            Secure Your Account
          </p>

          <h2 className="text-5xl font-extrabold leading-[1.1] tracking-tight">
            One Account.
            <span className="mt-1 block bg-gradient-to-r from-[#4ADE80] via-[#22C55E] to-[#2DD4BF] bg-clip-text text-transparent">
              Your Security.
            </span>
          </h2>

          <p className="mt-6 max-w-md text-base leading-7 text-[#A7BDB5]">
            Create your personal password to securely access
            your academic information and student portal.
          </p>

          {/* Interactive Readiness Meter Pill */}
          <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 backdrop-blur-xs">
            <KeyRound size={17} className="text-[#4ADE80]" />
            <span className="text-xs font-semibold text-[#C7D6D0]">
              Setup Progress:
            </span>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={`h-2 w-6 rounded-full transition-all duration-300 ${
                    readinessScore >= level
                      ? 'bg-gradient-to-r from-[#4ADE80] to-[#22C55E] shadow-[0_0_10px_rgba(74,222,128,0.5)]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs tracking-wide text-[#8FA39C]">
          © 2026 SmartCampus Management System
        </div>
      </div>

      {/* Right Section — Crisp Form Card */}
      <div className="relative z-10 flex w-full items-center justify-center px-5 py-10 lg:w-1/2">
        <div className="w-full max-w-md rounded-3xl border border-white bg-white p-6 shadow-[0_24px_64px_-16px_rgba(10,23,20,0.14)] sm:p-8">
          <div className="mb-7 text-center lg:text-left">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white shadow-lg shadow-[#22C55E]/30 lg:hidden">
              <ShieldCheck size={28} />
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#86EFAC] bg-[#F0FDF4] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
              ACCOUNT SECURITY
            </span>

            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0A1714]">
              Change your password
            </h2>

            <p className="mt-2 text-sm text-[#52635D]">
              Welcome, <span className="font-semibold text-[#0A1714]">{user?.email}</span>. Set a new password to continue.
            </p>
          </div>

          {/* Security Notice */}
          <div className="mb-6 flex gap-3.5 rounded-2xl border border-[#FBBF24] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]/60 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
              <ShieldCheck size={20} />
            </div>

            <div>
              <p className="text-sm font-bold text-[#92400E]">
                First login security
              </p>

              <p className="mt-1 text-xs leading-5 text-[#B45309]">
                You are using a temporary password. You must create
                a new password before accessing your portal.
              </p>
            </div>
          </div>

          {/* Password Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <PasswordInput
              label="Temporary Password"
              value={currentPassword}
              onChange={setCurrentPassword}
              visible={showCurrent}
              setVisible={setShowCurrent}
              placeholder="Enter your temporary password"
              autoComplete="current-password"
              accentRing="focus:border-[#14B8A6] focus:ring-[#14B8A6]/20"
            />

            <PasswordInput
              label="New Password"
              value={newPassword}
              onChange={setNewPassword}
              visible={showNew}
              setVisible={setShowNew}
              placeholder="Enter your new password"
              autoComplete="new-password"
              accentRing="focus:border-[#22C55E] focus:ring-[#22C55E]/20"
            />

            <PasswordInput
              label="Confirm New Password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              visible={showConfirm}
              setVisible={setShowConfirm}
              placeholder="Re-enter your new password"
              autoComplete="new-password"
              accentRing="focus:border-[#84CC16] focus:ring-[#84CC16]/20"
            />

            {/* Password Requirements */}
            <div className="rounded-2xl border border-[#E2EBE7] bg-[#F8FBF9] p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-bold text-[#163029]">
                  Password requirements
                </p>
                <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold text-[#15803D]">
                  {[hasMinLength, passwordsMatch, differentFromTemp].filter(Boolean).length}/3 Ready
                </span>
              </div>

              <div className="space-y-2 text-xs font-medium">
                <div
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 transition-colors ${
                    hasMinLength
                      ? 'bg-[#DCFCE7]/70 font-bold text-[#15803D]'
                      : 'text-[#5F706A]'
                  }`}
                >
                  <CheckCircle
                    size={15}
                    className={hasMinLength ? 'text-[#16A34A]' : 'text-[#94A8A1]'}
                  />
                  At least 8 characters
                </div>

                <div
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 transition-colors ${
                    passwordsMatch
                      ? 'bg-[#DCFCE7]/70 font-bold text-[#15803D]'
                      : 'text-[#5F706A]'
                  }`}
                >
                  <CheckCircle
                    size={15}
                    className={passwordsMatch ? 'text-[#16A34A]' : 'text-[#94A8A1]'}
                  />
                  Passwords must match
                </div>

                <div
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 transition-colors ${
                    differentFromTemp
                      ? 'bg-[#DCFCE7]/70 font-bold text-[#15803D]'
                      : 'text-[#5F706A]'
                  }`}
                >
                  <CheckCircle
                    size={15}
                    className={differentFromTemp ? 'text-[#16A34A]' : 'text-[#94A8A1]'}
                  />
                  Different from temporary password
                </div>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700"
              >
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] py-3.5 text-sm font-bold text-white shadow-[0_10px_26px_rgba(22,163,74,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#4ADE80] hover:to-[#22C55E] hover:shadow-[0_14px_32px_rgba(34,197,94,0.48)] active:translate-y-0 focus:outline-none focus:ring-4 focus:ring-[#22C55E]/35 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Updating Password...'
                : 'Change Password & Continue'}
            </button>
          </form>

          <p className="mt-7 text-center text-xs text-[#697D76]">
            Secure access to the SmartCampus platform
          </p>
        </div>
      </div>
    </div>
  )
}

export default ChangePassword