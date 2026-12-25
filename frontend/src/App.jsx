import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from 'react-router-dom'

import { useEffect, useState } from 'react'
import { Menu, Bell } from 'lucide-react'

import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/auth/ProtectedRoute'

import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'
import StudentSidebar from './components/layout/StudentSidebar'
import StudentTopbar from './components/layout/StudentTopbar'
import FacultySidebar from './components/layout/FacultySidebar'

import notificationService from './services/notificationService'

import Login from './pages/auth/Login'
import ActivateAccount from './pages/auth/ActivateAccount'
import StudentApplication from './pages/auth/StudentApplication'
import ChangePassword from './pages/auth/ChangePassword'

import Dashboard from './pages/admin/Dashboard'
import Students from './pages/admin/Students'
import Applications from './pages/admin/Applications'
import AdminTimetable from './pages/admin/Timetable'
import FacultyManagement from './pages/admin/FacultyManagement'
import CourseManagement from './pages/admin/CourseManagement'
import AcademicManagement from './pages/admin/AcademicManagement'
import Examinations from './pages/admin/Examinations'
import Classrooms from './pages/admin/Classrooms'
import Buildings from './pages/admin/Buildings'
import ResourceManagement from './pages/admin/ResourceManagement'
import ResourceBookingManagement from './pages/admin/ResourceBookingManagement'
import CampusNavigation from './pages/admin/CampusNavigation'

import StudentDashboard from './pages/student/Dashboard'
import StudentProfile from './pages/student/Profile'
import StudentCourses from './pages/student/Courses'
import StudentTimetable from './pages/student/Timetable'
import StudentAttendance from './pages/student/Attendance'
import StudentExaminations from './pages/student/Examinations'

import FacultyDashboard from './pages/faculty/Dashboard'
import FacultyCourses from './pages/faculty/Courses'
import FacultyTimetable from './pages/faculty/Timetable'
import FacultyStudents from './pages/faculty/Students'
import FacultyAttendance from './pages/faculty/Attendance'
import FacultyProfile from './pages/faculty/Profile'

import ResourceBookings from './pages/ResourceBookings'
import CampusRouteFinder from './pages/CampusRouteFinder'
import Notifications from './pages/Notifications'
import NotificationManagement from './pages/admin/NotificationManagement'
import SemesterManagement from './pages/admin/SemesterManagement'

// --------------------------------------------------
// ADMIN LAYOUT
// --------------------------------------------------

function AdminLayout() {
  return (
    <div className="min-h-screen bg-[#F8FBF9] text-[#0A1714]">
      <Sidebar />

      <div className="min-h-screen lg:ml-64">
        <Topbar />

        <main className="p-5 sm:p-8">
          <Routes>
            <Route index element={<Dashboard />} />

            <Route path="students" element={<Students />} />
            <Route path="applications" element={<Applications />} />
            <Route path="faculty" element={<FacultyManagement />} />

            <Route path="courses" element={<CourseManagement />} />
            <Route path="academic" element={<AcademicManagement />} />
            <Route path="timetable" element={<AdminTimetable />} />
            <Route path="semesters" element={<SemesterManagement />} />

            <Route path="examinations" element={<Examinations />} />

            <Route path="classrooms" element={<Classrooms />} />
            <Route path="buildings" element={<Buildings />} />

            <Route path="resources" element={<ResourceManagement />} />

            <Route
              path="resource-bookings"
              element={<ResourceBookingManagement />}
            />

            <Route
              path="notifications"
              element={<NotificationManagement />}
            />

            <Route path="navigation" element={<CampusNavigation />} />

            <Route
              path="*"
              element={
                <div className="rounded-3xl border border-[#E2EBE7] bg-white p-8 font-medium text-[#52635D] shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
                  This page is under development.
                </div>
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  )
}

// --------------------------------------------------
// STUDENT LAYOUT
// --------------------------------------------------

function StudentLayout() {
  return (
    <div className="min-h-screen bg-[#F8FBF9] text-[#0A1714]">
      <StudentSidebar />

      <div className="min-h-screen lg:ml-64">
        <StudentTopbar />

        <main className="p-5 sm:p-8">
          <Routes>
            <Route index element={<StudentDashboard />} />

            <Route path="profile" element={<StudentProfile />} />
            <Route path="courses" element={<StudentCourses />} />
            <Route path="timetable" element={<StudentTimetable />} />
            <Route path="attendance" element={<StudentAttendance />} />

            <Route
              path="examinations"
              element={<StudentExaminations />}
            />

            <Route
              path="resources"
              element={<ResourceBookings />}
            />

            <Route
              path="navigation"
              element={<CampusRouteFinder />}
            />

            <Route
              path="notifications"
              element={<Notifications />}
            />

            <Route
              path="*"
              element={
                <div className="rounded-3xl border border-[#E2EBE7] bg-white p-8 font-medium text-[#52635D] shadow-[0_4px_18px_rgba(10,23,20,0.04)]">
                  This student page is under development.
                </div>
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  )
}

// --------------------------------------------------
// FACULTY LAYOUT
// --------------------------------------------------

function FacultyLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  // Fetch unread notifications
  const fetchUnreadCount = async () => {
    try {
      const response = await notificationService.getMyNotifications()
      const data = response.data

      setUnreadCount(
        data.unread_count ??
          data.notifications?.filter(
            (notification) => !notification.is_read
          ).length ??
          0
      )
    } catch (error) {
      console.error('Failed to fetch notification count:', error)
    }
  }

  // Initial fetch and automatic refresh
  useEffect(() => {
    fetchUnreadCount()

    const interval = setInterval(fetchUnreadCount, 60000)

    return () => clearInterval(interval)
  }, [])

  // Faculty logout
  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#F8FBF9] text-[#0A1714]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0A1714]/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Faculty Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <FacultySidebar
          onClose={() => setSidebarOpen(false)}
          onLogout={handleLogout}
        />
      </div>

      {/* Main Content */}
      <div className="min-h-screen lg:ml-64">
        {/* Faculty Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2EBE7] bg-white/95 px-5 shadow-[0_4px_18px_rgba(10,23,20,0.03)] backdrop-blur-md sm:px-8">
          {/* Left Section */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-[#CBE6D8] bg-[#F8FBF9] p-2 text-[#163029] transition hover:border-[#4ADE80] hover:bg-[#F0FDF4] lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-sm font-extrabold text-[#0A1714]">
                Faculty Workspace
              </p>

              <p className="text-xs font-medium text-[#5F706A]">
                SmartCampus Management System
              </p>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-4">
            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/faculty/notifications')}
              title={
                unreadCount > 0
                  ? `${unreadCount} unread notifications`
                  : 'Notifications'
              }
              className="relative rounded-xl border border-[#E2EBE7] bg-[#F8FBF9] p-2 text-[#52635D] transition hover:border-[#86EFAC] hover:bg-[#F0FDF4] hover:text-[#15803D]"
            >
              <Bell size={21} />

              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] px-1 text-[10px] font-extrabold text-white shadow-[0_4px_10px_rgba(22,163,74,0.35)]">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {/* Faculty Profile */}
            <div className="text-right">
              <p className="text-sm font-bold text-[#0A1714]">
                {user?.email}
              </p>

              <p className="text-xs font-semibold text-[#15803D]">
                Faculty
              </p>
            </div>
          </div>
        </header>

        {/* Faculty Pages */}
        <main className="p-5 sm:p-8">
          <Routes>
            <Route index element={<FacultyDashboard />} />

            <Route path="courses" element={<FacultyCourses />} />
            <Route path="students" element={<FacultyStudents />} />
            <Route path="timetable" element={<FacultyTimetable />} />
            <Route path="attendance" element={<FacultyAttendance />} />
            <Route path="profile" element={<FacultyProfile />} />

            <Route
              path="resources"
              element={<ResourceBookings />}
            />

            <Route
              path="navigation"
              element={<CampusRouteFinder />}
            />

            <Route
              path="notifications"
              element={<Notifications />}
            />

            <Route
              path="*"
              element={<Navigate to="/faculty" replace />}
            />
          </Routes>
        </main>
      </div>
    </div>
  )
}

// --------------------------------------------------
// APPLICATION ROUTES
// --------------------------------------------------

function AppRoutes() {
  return (
    <Routes>
      {/* PUBLIC ROUTES */}

      <Route path="/login" element={<Login />} />
      <Route path="/apply" element={<StudentApplication />} />
      <Route path="/activate-account" element={<ActivateAccount />} />

      {/* PASSWORD CHANGE */}

      <Route
        path="/change-password"
        element={
          <ProtectedRoute allowedRoles={['Student', 'Faculty']}>
            <ChangePassword />
          </ProtectedRoute>
        }
      />

      {/* ADMIN PORTAL */}

      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allowedRoles={['Admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      />

      {/* STUDENT PORTAL */}

      <Route
        path="/student/*"
        element={
          <ProtectedRoute allowedRoles={['Student']}>
            <StudentLayout />
          </ProtectedRoute>
        }
      />

      {/* FACULTY PORTAL */}

      <Route
        path="/faculty/*"
        element={
          <ProtectedRoute allowedRoles={['Faculty']}>
            <FacultyLayout />
          </ProtectedRoute>
        }
      />

      {/* DEFAULT ROUTES */}

      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  )
}

// --------------------------------------------------
// MAIN APP
// --------------------------------------------------

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App