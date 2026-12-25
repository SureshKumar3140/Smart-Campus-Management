import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, isAuthenticated } = useAuth()
  const location = useLocation()

  // Wait until session verification is complete
  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F8FBF9]">
        <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#22C55E]/15 blur-3xl" />

        <div className="relative z-10 rounded-3xl border border-[#CBE6D8] bg-white px-8 py-7 text-center shadow-[0_12px_32px_-10px_rgba(10,23,20,0.08)]">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#DCFCE7] border-t-[#16A34A]" />
          <p className="mt-4 text-sm font-bold text-[#163029]">
            Checking authentication...
          </p>
        </div>
      </div>
    )
  }

  // Redirect unauthenticated users
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Force students to change their temporary password
  const isPasswordChangePage =
    location.pathname === '/change-password'

  if (
    user.must_change_password &&
    !isPasswordChangePage
  ) {
    return <Navigate to="/change-password" replace />
  }

  // Check the user's actual role
  if (!allowedRoles.includes(user.role)) {
    if (user.role === 'Admin') {
      return <Navigate to="/admin" replace />
    }

    if (user.role === 'Student') {
      return <Navigate to="/student" replace />
    }

    if (user.role === 'Faculty') {
      return <Navigate to="/faculty" replace />
    }

    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute