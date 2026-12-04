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

  return {
    totalAdmins: row.totalAdmins,

    totalProjects: projectStats.totalProjects,
    completedProjects: projectStats.completedProjects,
    ongoingProjects: projectStats.ongoingProjects,

    totalBookings: 0,
    newBookings: 0,
    confirmedBookings: 0,
    completedBookings: 0,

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