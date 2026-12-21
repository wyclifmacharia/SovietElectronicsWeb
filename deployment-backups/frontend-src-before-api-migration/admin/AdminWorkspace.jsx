
import { Link, useLocation } from 'react-router'
import AdminGallery from './AdminGallery.jsx'
import AdminDashboardStats from './AdminDashboardStats.jsx'
import AdminBookings from './AdminBookings.jsx'
import AdminContactMessages from './AdminContactMessages.jsx'
import AdminServicesCategories from './AdminServicesCategories.jsx'
import AdminProjects from './AdminProjects.jsx'
import AdminActivityTrend from './AdminActivityTrend.jsx'
import AdminTestimonials from './AdminTestimonials.jsx'
import './AdminWorkspace.css'
import AdminWebsiteSettings from './AdminWebsiteSettings.jsx'
import AdminUsers from './AdminUsers.jsx'

const upcomingModules = [
  
  
]

export default function AdminWorkspace({
  session,
  onLogout,
}) {
  const location = useLocation()
  const admin = session.admin

  const isBookings =
    location.pathname === '/admin/bookings'

  const isContacts =
    location.pathname === '/admin/contact-messages'

  const isServices =
    location.pathname === '/admin/services'

  const isProjects =
    location.pathname === '/admin/projects'
  const isGallery =
   location.pathname === '/admin/gallery'
  const isTestimonials =
   location.pathname === '/admin/testimonials'
  const isWebsiteSettings =
   location.pathname === '/admin/website-settings'
  const isAdminUsers = location.pathname === '/admin/users'


  const isOverview =
    !isBookings && !isContacts && !isServices && !isProjects && !isGallery&& !isTestimonials && !isWebsiteSettings && !isAdminUsers

  return (
    <div className="aw-shell">
      <aside className="aw-sidebar">
        <div className="aw-brand">
          <span className="aw-brand-symbol">S.</span>
          <span>
            <strong>SOVIET BUSINESS</strong>
            <small>ADMINISTRATION</small>
          </span>
        </div>

        <div className="aw-sidebar-label">
          MANAGEMENT
        </div>

        <nav aria-label="Administrator navigation">
          <Link
            to="/admin"
            className={
              isOverview
                ? 'aw-nav-current'
                : 'aw-nav-upcoming'
            }
            aria-current={isOverview ? 'page' : undefined}
          >
            Dashboard overview
          </Link>

          <Link
            to="/admin/bookings"
            className={
              isBookings
                ? 'aw-nav-current'
                : 'aw-nav-upcoming'
            }
            aria-current={isBookings ? 'page' : undefined}
          >
            Customer bookings
          </Link>

          <Link
            to="/admin/contact-messages"
            className={
              isContacts
                ? 'aw-nav-current'
                : 'aw-nav-upcoming'
            }
            aria-current={isContacts ? 'page' : undefined}
          >
            Contact messages
          </Link>

          <Link
            to="/admin/services"
            className={
              isServices
                ? 'aw-nav-current'
                : 'aw-nav-upcoming'
            }
            aria-current={isServices ? 'page' : undefined}
          >
            Services & categories
          </Link>

          <Link
            to="/admin/projects"
            className={
              isProjects
                ? 'aw-nav-current'
                : 'aw-nav-upcoming'
            }
            aria-current={isProjects ? 'page' : undefined}
          >
            Projects
          </Link>
          <Link
           to="/admin/gallery"
           className={
            isGallery
             ? 'aw-nav-current'
             : 'aw-nav-upcoming'
          }
           aria-current={isGallery ? 'page' : undefined}
       >
      Gallery
      </Link>
      <Link
          to="/admin/testimonials"
           className={
           isTestimonials
            ? 'aw-nav-current'
           : 'aw-nav-upcoming'
    }
   aria-current={isTestimonials ? 'page' : undefined}
  >
  Testimonials
 </Link>
 <Link
  to="/admin/website-settings"
  className={
    isWebsiteSettings
      ? 'aw-nav-current'
      : 'aw-nav-upcoming'
  }
  aria-current={
    isWebsiteSettings ? 'page' : undefined
  }
>
  Website settings
</Link>


          {String(admin.role || '').toUpperCase() === 'SUPER_ADMIN' && (
            <Link to="/admin/users"
              className={isAdminUsers ? 'aw-nav-current' : 'aw-nav-upcoming'}
              aria-current={isAdminUsers ? 'page' : undefined}>
              Admin users
            </Link>
          )}
          {upcomingModules.map((module) => (
            <div
              className="aw-nav-upcoming"
              key={module}
            >
              <span>{module}</span>
              <small>Soon</small>
            </div>
          ))}
        </nav>

        <div className="aw-sidebar-bottom">
          <Link to="/">
            Visit public website ↗
          </Link>
        </div>
      </aside>

      <main className="aw-main">
        <header className="aw-header">
          <span className="aw-header-location">
            SOVIET / ADMIN /{' '}
          {isAdminUsers ? 'ADMIN USERS' : isGallery ? 'GALLERY'
            : isProjects
              ? 'PROJECTS'
              : isServices
                ? 'SERVICES & CATEGORIES'
                : isContacts
                  ? 'CONTACT MESSAGES'
                  : isBookings
                    ? 'BOOKINGS'
                    : 'OVERVIEW'}
          </span>

          <div className="aw-header-actions">
            <nav
              className="aw-header-nav"
              aria-label="Quick administrator navigation"
            >
              <Link
                to="/admin"
                aria-current={isOverview ? 'page' : undefined}
              >
                Overview
              </Link>

              <Link
                to="/admin/bookings"
                aria-current={isBookings ? 'page' : undefined}
              >
                Bookings
              </Link>

              <Link
                to="/admin/contact-messages"
                aria-current={isContacts ? 'page' : undefined}
              >
                Contact messages
              </Link>

              <Link
                to="/admin/services"
                aria-current={isServices ? 'page' : undefined}
              >
                Services
              </Link>

              <Link
                to="/admin/projects"
                aria-current={isProjects ? 'page' : undefined}
              >
                Projects
              </Link>

              <Link
               to="/admin/gallery"
               aria-current={isGallery ? 'page' : undefined}
             >
              Gallery
              </Link>
              <Link
                to="/admin/website-settings"
                 aria-current={
                 isWebsiteSettings ? 'page' : undefined
             }
            >
            Settings
           </Link>
            </nav>

            <button
              type="button"
              className="aw-logout"
              onClick={onLogout}
            >
              Sign out ↗
            </button>
          </div>
        </header>

        <div className="aw-content">
          <div className={`aw-heading${(isOverview || isBookings) ? ' aw-heading-with-trend' : ''}`}>
            <div>
              <span className="aw-eyebrow">
                SOVIET BUSINESS / CONTROL CENTER
              </span>


  {isAdminUsers ? (
  <>
    <h1>Administrator <span>accounts.</span></h1>
    <p>Manage privileged dashboard access and create new administrators.</p>
  </>
) : isWebsiteSettings ? (
  <>
    <h1>
      Website
      <span>configuration.</span>
    </h1>
    <p>
      Manage your business identity, contact
      information, and public website settings.
    </p>
  </>
) : isTestimonials ? (
  <>
    <h1>
      Customer
      <span>experiences.</span>
    </h1>
    <p>
      Review customer feedback, track moderation
      status, and manage your testimonials.
    </p>
  </>
) :isGallery ? (
                <>
                  <h1>
                    Gallery
                    <span>management.</span>
                  </h1>
                  <p>
               Organize business imagery, review project
               associations, and manage gallery content.
                  </p>
                </>
              ) :

              isProjects ? (
                <>
                  <h1>
                    Project
                    <span>portfolio.</span>
                  </h1>
                  <p>
                    Showcase completed work, track ongoing projects,
                    and manage your business portfolio.
                  </p>
                </>
              ) : isServices ? (
                <>
                  <h1>
                    Business
                    <span>offerings.</span>
                  </h1>
                  <p>
                    Maintain a professional service catalogue
                    with organized categories and clear
                    visibility controls.
                  </p>
                </>
              ) : isContacts ? (
                <>
                  <h1>
                    Customer
                    <span>communications.</span>
                  </h1>
                  <p>
                    Review incoming enquiries, manage
                    customer communications, and keep
                    every message organized.
                  </p>
                </>
              ) : isBookings ? (
                <>
                  <h1>
                    Customer
                    <span>operations.</span>
                  </h1>
                  <p>
                    Every customer booking, organized
                    in one professional workspace.
                  </p>
                </>
              ) : (
                <>
                  <h1>
                    Welcome back,
                    <span>
                      {admin.name || 'Administrator'}.
                    </span>
                  </h1>
                  <p>
                    Manage your business with a clear,
                    up-to-date view of its operations.
                  </p>
                </>
              )}
            </div>

            {(isOverview || isBookings) && (
              <div className="aw-trend-slot">
                <AdminActivityTrend token={session.token} onLogout={onLogout} />
              </div>
            )}

            <div
              className="aw-avatar"
              aria-hidden="true"
            >
              {(admin.name || 'A')
                .charAt(0)
                .toUpperCase()}
            </div>
          </div>
{isAdminUsers ? (
  <AdminUsers token={session.token} />
) : isWebsiteSettings ? (
  <AdminWebsiteSettings
    token={session.token}
    onLogout={onLogout}
  />
) : isTestimonials ? (
  <AdminTestimonials
    token={session.token}
    onLogout={onLogout}
  />
) : isGallery ? (
            <AdminGallery
              token={session.token}
              onLogout={onLogout}
            />
          ) :isProjects ? (
            <AdminProjects
              token={session.token}
              onLogout={onLogout}
            />
          ) : isServices ? (
            <AdminServicesCategories
              token={session.token}
              onLogout={onLogout}
            />
          ) : isContacts ? (
            <AdminContactMessages
              token={session.token}
              onLogout={onLogout}
            />
          ) : isBookings ? (
            <AdminBookings
              token={session.token}
              onLogout={onLogout}
            />
          ) : (
            <AdminDashboardStats
              token={session.token}
              onLogout={onLogout}
            />
          )}
        </div>
      </main>
    </div>
  )
}
