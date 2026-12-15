const { getPool } = require("../config/db");

const getDashboardStats = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
  SELECT
    (SELECT COUNT(*)
     FROM dbo.admin) AS totalAdmins,

    (SELECT COUNT(*)
     FROM dbo.admin
     WHERE is_active = 1) AS activeAdmins,

    (SELECT COUNT(*)
     FROM dbo.services) AS totalServices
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
// =============================================
// LIVE CONTACT MESSAGE DASHBOARD STATISTICS
// PHASE 10 - STEP 10.6A
// =============================================

const contactResult = await pool.request().query(`
    SELECT

        COUNT(*) AS totalContactMessages,

        COUNT(
            CASE
                WHEN status = 'NEW'
                THEN 1
            END
        ) AS newContactMessages,

        COUNT(
            CASE
                WHEN status = 'READ'
                THEN 1
            END
        ) AS readContactMessages,

        COUNT(
            CASE
                WHEN status = 'REPLIED'
                THEN 1
            END
        ) AS repliedContactMessages,

        COUNT(
            CASE
                WHEN status = 'ARCHIVED'
                THEN 1
            END
        ) AS archivedContactMessages,

COUNT(
    CASE
        WHEN CAST(
            created_at AT TIME ZONE 'UTC'
                       AT TIME ZONE 'E. Africa Standard Time'
            AS date
        ) = CAST(
            SYSUTCDATETIME() AT TIME ZONE 'UTC'
                            AT TIME ZONE 'E. Africa Standard Time'
            AS date
        )
        THEN 1
    END
) AS messagesToday
    FROM dbo.contact_messages;
`);

const contactStats = contactResult.recordset[0];
// =============================================
// LIVE TESTIMONIAL DASHBOARD STATISTICS
// PHASE 11 - STEP 11.7
// =============================================

const testimonialResult = await pool.request().query(`
    SELECT
        COUNT(*) AS totalTestimonials,

        COUNT(
            CASE
                WHEN status = N'PENDING'
                THEN 1
            END
        ) AS pendingTestimonials,

        COUNT(
            CASE
                WHEN status = N'APPROVED'
                THEN 1
            END
        ) AS approvedTestimonials,

        COUNT(
            CASE
                WHEN status = N'REJECTED'
                THEN 1
            END
        ) AS rejectedTestimonials,

        COUNT(
            CASE
                WHEN status = N'ARCHIVED'
                THEN 1
            END
        ) AS archivedTestimonials,

        COUNT(
            CASE
                WHEN status = N'APPROVED'
                 AND consent_to_publish = 1
                 AND is_featured = 1
                THEN 1
            END
        ) AS featuredTestimonials,

        COALESCE(
            CONVERT(
                DECIMAL(4, 2),
                AVG(
                    CASE
                        WHEN status = N'APPROVED'
                         AND consent_to_publish = 1
                        THEN CAST(rating AS DECIMAL(4, 2))
                    END
                )
            ),
            CONVERT(DECIMAL(4, 2),
             0)
        ) AS averageTestimonialRating


    FROM dbo.testimonials;
`);

const testimonialStats = testimonialResult.recordset[0];

const bookingStats = bookingResult.recordset[0];

  // =============================================
  // LIVE WEBSITE VISITOR STATISTICS
  // Kenya timezone: Africa/Nairobi (UTC+03:00)
  // =============================================

  const visitorResult = await pool.request().query(`
    SELECT
      COUNT(*) AS totalVisitors,

      COUNT(
        CASE
          WHEN CAST(
            last_seen_at AT TIME ZONE 'UTC'
                         AT TIME ZONE 'E. Africa Standard Time'
            AS date
          ) = CAST(
            SYSUTCDATETIME() AT TIME ZONE 'UTC'
                             AT TIME ZONE 'E. Africa Standard Time'
            AS date
          )
          THEN 1
        END
      ) AS todayVisitors

    FROM dbo.website_visitors;
  `);

  const visitorStats = visitorResult.recordset[0];


  return {
    totalAdmins: row.totalAdmins,
    activeAdmins: row.activeAdmins,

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
    
    // =============================================
// TESTIMONIAL STATISTICS
// =============================================

totalTestimonials:
    testimonialStats.totalTestimonials,

pendingTestimonials:
    testimonialStats.pendingTestimonials,

approvedTestimonials:
    testimonialStats.approvedTestimonials,

rejectedTestimonials:
    testimonialStats.rejectedTestimonials,

archivedTestimonials:
    testimonialStats.archivedTestimonials,

featuredTestimonials:
    testimonialStats.featuredTestimonials,

averageTestimonialRating:
    Number(testimonialStats.averageTestimonialRating),

    unreadMessages: contactStats.newContactMessages,
    totalContactMessages: contactStats.totalContactMessages,
    newContactMessages: contactStats.newContactMessages,
    readContactMessages: contactStats.readContactMessages,
    repliedContactMessages: contactStats.repliedContactMessages,
    archivedContactMessages: contactStats.archivedContactMessages,

    contactMessagesToday: contactStats.messagesToday,

    totalVisitors: visitorStats.totalVisitors,
    todayVisitors: visitorStats.todayVisitors,
  };
};

module.exports = {
  getDashboardStats,
};