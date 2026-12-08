const { getPool } = require("../config/db");

const getDashboardStats = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      (SELECT COUNT(*)
       FROM admins
       WHERE is_active = 1) AS totalAdmins,

      (SELECT COUNT(*)
       FROM services) AS totalServices
  `);

  const row = result.recordset[0];
  const projectResult = await pool.request().query(`
  SELECT
    COUNT(*) AS totalProjects,

    COUNT(
      CASE
        WHEN status = 'COMPLETED' THEN 1
      END
    ) AS completedProjects,

    COUNT(
      CASE
        WHEN status = 'ONGOING' THEN 1
      END
    ) AS ongoingProjects

  FROM dbo.projects
`);

const projectStats = projectResult.recordset[0];
// Get total gallery images from SQL Server
const galleryResult = await pool.request().query(`
  SELECT
    COUNT(*) AS galleryImages
  FROM dbo.gallery_images
`);

const galleryStats = galleryResult.recordset[0];
// ========================================
// LIVE BOOKING DASHBOARD STATISTICS
// ========================================

const bookingResult = await pool.request().query(`
  SELECT

    COUNT(*) AS totalBookings,

    COUNT(
      CASE
        WHEN status = 'NEW' THEN 1
      END
    ) AS newBookings,

    COUNT(
      CASE
        WHEN status = 'CONFIRMED' THEN 1
      END
    ) AS confirmedBookings,

    COUNT(
      CASE
        WHEN status = 'IN_PROGRESS' THEN 1
      END
    ) AS inProgressBookings,

    COUNT(
      CASE
        WHEN status = 'COMPLETED' THEN 1
      END
    ) AS completedBookings,

    COUNT(
      CASE
        WHEN status = 'CANCELLED' THEN 1
      END
    ) AS cancelledBookings,

    COUNT(
      CASE
        WHEN scheduled_date IS NOT NULL
         AND scheduled_time IS NOT NULL
         AND assigned_staff_id IS NOT NULL
         AND status IN ('CONFIRMED', 'IN_PROGRESS')
        THEN 1
      END
    ) AS scheduledBookings,

    COUNT(
      CASE
        WHEN status = 'CONFIRMED'
         AND scheduled_date IS NULL
        THEN 1
      END
    ) AS awaitingSchedulingBookings

  FROM dbo.bookings
`);

const bookingStats = bookingResult.recordset[0];

  return {
    totalAdmins: row.totalAdmins,

    totalProjects: projectStats.totalProjects,
    completedProjects: projectStats.completedProjects,
    ongoingProjects: projectStats.ongoingProjects,

    totalBookings: bookingStats.totalBookings,
    newBookings: bookingStats.newBookings,
    confirmedBookings: bookingStats.confirmedBookings,
    completedBookings: bookingStats.completedBookings,
    inProgressBookings: bookingStats.inProgressBookings,
    cancelledBookings: bookingStats.cancelledBookings,
    scheduledBookings: bookingStats.scheduledBookings,
    awaitingSchedulingBookings: bookingStats.awaitingSchedulingBookings,

    totalServices: row.totalServices,

    galleryImages: galleryStats.galleryImages,
    testimonials: 0,

    unreadMessages: 0,

    totalVisitors: 0,
    todayVisitors: 0,
  };
};

module.exports = {
  getDashboardStats,
};