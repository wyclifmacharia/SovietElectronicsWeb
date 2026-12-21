import { apiFetch } from "./config/api";

import { lazy, Suspense, useState } from 'react'
import {
  Navigate,
  Route,
  Routes,
} from 'react-router'

import PublicVisitorTracker from './components/PublicVisitorTracker.jsx'

// Lazy-loaded pages for production code splitting
const App = lazy(() => import('./App.jsx'))

const ReviewsPage = lazy(
  () => import('./components/ReviewsPage.jsx')
)

const AdminLogin = lazy(
  () => import('./admin/AdminLogin.jsx')
)

const AdminWorkspace = lazy(
  () => import('./admin/AdminWorkspace.jsx')
)

export default function SiteRoutes() {
  const [session, setSession] = useState(null)

  async function handleLogout() {
    const token = session?.token

    // Clear the active React session.
    setSession(null)

    if (!token) return

    try {
      const response = await apiFetch(
        '/api/admin/auth/logout',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        console.warn(
          'Backend logout acknowledgement failed.'
        )
      }
    } catch (error) {
      console.warn(
        'Backend logout request failed:',
        error
      )
    }
  }

  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          style={{
            minHeight: '40vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '3rem',
            textAlign: 'center',
            fontFamily: 'inherit',
          }}
        >
          Loading page...
        </div>
      }
    >
      <Routes>

        {/* PUBLIC HOMEPAGE */}
        <Route
          path="/"
          element={
            <>
              <PublicVisitorTracker />
              <App />
            </>
          }
        />

        {/* DEDICATED CUSTOMER REVIEWS PAGE */}
        <Route
          path="/reviews"
          element={
            <>
              <PublicVisitorTracker />
              <ReviewsPage />
            </>
          }
        />

        {/* ADMINISTRATOR LOGIN */}
        <Route
          path="/admin/login"
          element={
            session ? (
              <Navigate to="/admin" replace />
            ) : (
              <AdminLogin onLogin={setSession} />
            )
          }
        />

        {/* ADMIN GALLERY */}
        <Route
          path="/admin/gallery"
          element={
            session ? (
              <AdminWorkspace
                session={session}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/admin/login" replace />
            )
          }
        />

        {/* ADMIN TESTIMONIALS */}
        <Route
          path="/admin/testimonials"
          element={
            session ? (
              <AdminWorkspace
                session={session}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/admin/login" replace />
            )
          }
        />

        {/* ADMIN DASHBOARD */}
        <Route
          path="/admin"
          element={
            session ? (
              <AdminWorkspace
                session={session}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/admin/login" replace />
            )
          }
        />

        {/* WEBSITE SETTINGS */}
        <Route
          path="/admin/website-settings"
          element={
            session ? (
              <AdminWorkspace
                session={session}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/admin/login" replace />
            )
          }
        />

        {/* CUSTOMER BOOKINGS MANAGEMENT */}
        <Route
          path="/admin/bookings"
          element={
            session ? (
              <AdminWorkspace
                session={session}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/admin/login" replace />
            )
          }
        />

        {/* CONTACT MESSAGES MANAGEMENT */}
        <Route
          path="/admin/contact-messages"
          element={
            session ? (
              <AdminWorkspace
                session={session}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/admin/login" replace />
            )
          }
        />

        {/* SERVICES AND CATEGORIES MANAGEMENT */}
        <Route
          path="/admin/services"
          element={
            session ? (
              <AdminWorkspace
                session={session}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/admin/login" replace />
            )
          }
        />

        {/* PROJECTS MANAGEMENT */}
        <Route
          path="/admin/projects"
          element={
            session ? (
              <AdminWorkspace
                session={session}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/admin/login" replace />
            )
          }
        />

        {/* SUPER ADMIN USER MANAGEMENT */}
        <Route
          path="/admin/users"
          element={
            session &&
            String(session.admin?.role || '').toUpperCase() ===
              'SUPER_ADMIN' ? (
              <AdminWorkspace
                session={session}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate
                to={session ? '/admin' : '/admin/login'}
                replace
              />
            )
          }
        />

        {/* UNKNOWN ROUTES */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </Suspense>
  )
}
