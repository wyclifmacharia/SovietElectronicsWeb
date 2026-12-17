'use strict';

// Mounted AFTER /api/admin/auth and BEFORE the other /api/admin routes.
// protectAdmin loads the role from SQL Server on every request. Never trust
// a role supplied by the browser or stored in a stale JWT claim.
const accessByRole = Object.freeze({
  // Existing administrator behavior is preserved. /api/admin/users itself
  // additionally requires SUPER_ADMIN in adminUsersRoutes.js.
  SUPER_ADMIN: null,
  ADMIN: null,

  // Explicitly deny users, website publication/settings, test uploads, and
  // any unknown/new modules to specialist roles.
  MANAGER: new Set([
    'dashboard', 'analytics', 'services', 'service-categories',
    'projects', 'gallery', 'testimonials', 'bookings',
    'booking-staff', 'booking-notifications', 'contact-messages',
  ]),
  CONTENT_MANAGER: new Set([
    'dashboard', 'analytics', 'services', 'service-categories',
    'projects', 'gallery', 'testimonials',
  ]),
  BOOKING_MANAGER: new Set([
    'dashboard', 'analytics', 'bookings', 'booking-staff',
    'booking-notifications', 'contact-messages',
  ]),
});

const canAccessAdminModule = (role, moduleName) => {
  const normalizedRole = String(role || '').toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(accessByRole, normalizedRole)) {
    return false;
  }
  // SUPER_ADMIN and ADMIN keep their legacy access scope; Admin Users
  // is still blocked for ADMIN by its own protected router.
  if (normalizedRole === 'SUPER_ADMIN') return true;
  if (normalizedRole === 'ADMIN') return moduleName !== 'users';
  return accessByRole[normalizedRole].has(moduleName);
};

const adminRoleAccess = (req, res, next) => {
  // app.use('/api/admin', ...) strips the mount path from req.path.
  const moduleName = String(req.path || '')
    .split('/')
    .filter(Boolean)[0]?.toLowerCase() || '';

  if (!canAccessAdminModule(req.admin?.role, moduleName)) {
    return res.status(403).json({
      success: false,
      message: 'Your administrator role does not permit access to this module.',
    });
  }
  return next();
};

module.exports = adminRoleAccess;
module.exports.canAccessAdminModule = canAccessAdminModule;
