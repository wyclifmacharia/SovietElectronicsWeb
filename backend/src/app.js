const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const {getPool} = require("./config/db");
const app = express();
const path = require("path");

//const lipaNaMpesaRoutes = require("./routes/routes.lipanampesa");
const adminAuthRoutes = require("./routes/adminAuthRoutes");
const adminUsersRoutes = require('./routes/adminUsersRoutes');
const adminDashboardRoutes = require("./routes/adminDashboardRoutes");
const adminServiceCategoryRoutes = require("./routes/adminServiceCategoryRoutes");
const serviceCategoryRoutes = require("./routes/serviceCategoryRoutes");
const adminServiceRoutes = require("./routes/adminServiceRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const adminProjectRoutes = require("./routes/adminProjectRoutes");
// Admin gallery routes
const adminGalleryRoutes = require("./routes/adminGalleryRoutes");
// Test routes for the upload image  temporaly
const uploadTestRoutes = require("./routes/uploadTestRoutes");
const projectRoutes = require("./routes/projectRoutes" );
// Public gallery routes
const galleryRoutes = require("./routes/galleryRoutes");
// Public booking routes

const bookingRoutes = require("./routes/bookingRoutes"
);
const adminBookingStaffRoutes = require("./routes/adminBookingStaffRoutes"
);
//admin booking routes
const adminBookingRoutes = require("./routes/adminBookingRoutes"
);
const adminBookingNotificationRoutes = require("./routes/adminBookingNotificationRoutes"
);
// Public contact routes
const contactRoutes = require("./routes/contactRoutes");
// Admin contact message routes
const adminContactMessageRoutes =require("./routes/adminContactMessageRoutes");
  // Testimonial routes
  const testimonialRoutes =require("./routes/testimonialRoutes");
  // Admin testimonial routes
  const adminTestimonialRoutes =require("./routes/adminTestimonialRoutes");
  // Admin website settings routes
  const adminWebsiteSettingsRoutes =require("./routes/adminWebsiteSettingsRoutes");
  // Public website settings routes
  const publicWebsiteSettingsRoutes =require("./routes/publicWebsiteSettingsRoutes");
  // Public visitor tracking routes
  const publicVisitorRoutes = require("./routes/publicVisitorRoutes");
  // Admin booking trend routes
  const adminBookingTrendRoutes = require('./routes/adminBookingTrendRoutes')
// Security middleware
app.use(helmet());

// CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Request logging
app.use(morgan("dev"));

// Parse JSON requests
app.use(express.json());

// Parse URL encoded requests
app.use(express.urlencoded({ extended: true }));
// Serve uploaded files
// app.use( "/uploads",express.static(path.join(__dirname, "../uploads")));
// Serve publicly accessible uploaded media.
// app.use(
//   "/uploads",
//   helmet.crossOriginResourcePolicy({
//     policy: "cross-origin",
//   }),
//   express.static(
//     path.join(__dirname, "../uploads")
//   )
// );

// Serve publicly accessible uploaded media.
app.use(
  "/uploads",
  express.static(
    path.join(__dirname, "../uploads"),
    {
      setHeaders: (res) => {
        res.setHeader(
          "Cross-Origin-Resource-Policy",
          "cross-origin"
        );
      },
    }
  )
);




// Health check !!
app.get("/api/health", async (req, res) => {
  try {
const pool = getPool();

    const result = await pool
      .request()
      .query(`
        SELECT
          DB_NAME() AS databaseName,
          GETDATE() AS serverTime
      `);

    res.status(200).json({
      success: true,
      message: "Soviet Business API is running",
      database: "connected",
      databaseName: result.recordset[0].databaseName,
      serverTime: result.recordset[0].serverTime,
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: "API is running but database is unavailable",
      database: "disconnected",
    });
  }
});


// API root
app.get("/api", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to SOVIET ELECTRONICS API",
  });
});

// Service category routes
app.use("/api/service-categories", serviceCategoryRoutes);

// Admin authentication routes
app.use("/api/admin/auth", adminAuthRoutes);
app.use('/api/admin/users', adminUsersRoutes);

// Admin dashboard routes
app.use("/api/admin/dashboard", adminDashboardRoutes);

// Admin service category routes
app.use("/api/admin/service-categories", adminServiceCategoryRoutes);
// Admin service routes
// SERVICE_OFFERINGS_API_V1: nested offerings of each existing service.
app.use('/api/admin/services/offerings', require('./routes/adminServiceOfferingsRoutes'));
app.use('/api/service-offerings', require('./routes/publicServiceOfferingsRoutes'));
app.use("/api/admin/services", adminServiceRoutes);
// Admin gallery routes
app.use("/api/admin/gallery", adminGalleryRoutes);
// Public gallery routes
app.use("/api/gallery", galleryRoutes);
// Service routes
app.use("/api/services", serviceRoutes);
// Test routes for the upload image
// app.use("/api/admin/upload-test",uploadTestRoutes);
// Temporary upload testing is development-only.
if (process.env.NODE_ENV !== "production") {
  app.use(
    "/api/admin/upload-test",
    uploadTestRoutes
  );
}
// Admin project routes
app.use("/api/admin/projects",adminProjectRoutes);
// LipaNaMpesa routes
// app.use("/api", lipaNaMpesaRoutes);
// Enable payment integration only when explicitly configured.
if (
  process.env.MPESA_ENABLED === "true"
) {
  const lipaNaMpesaRoutes = require(
    "./routes/routes.lipanampesa"
  );

  app.use("/api", lipaNaMpesaRoutes);
}
// Public project routes
app.use("/api/projects", projectRoutes);
// Public booking routes
app.use("/api/bookings", bookingRoutes);
// Admin booking routes
app.use("/api/admin/bookings", adminBookingRoutes);
// Admin booking staff routes
app.use("/api/admin/booking-staff", adminBookingStaffRoutes);
// Admin booking notification routes
app.use("/api/admin/booking-notifications", adminBookingNotificationRoutes
);
// Public contact routes
app.use("/api/contact", contactRoutes);
// Admin contact message routes
app.use("/api/admin/contact-messages", adminContactMessageRoutes);
// Testimonial routes
app.use("/api/testimonials", testimonialRoutes);
// Admin testimonial routes
app.use("/api/admin/testimonials", adminTestimonialRoutes);
// Admin website settings routes
app.use("/api/admin/website-settings", adminWebsiteSettingsRoutes);
// Public website settings routes
app.use("/api/website-settings", publicWebsiteSettingsRoutes);
// Public visitor tracking routes
app.use("/api/visitors/track", publicVisitorRoutes);
// Admin booking trend routes
app.use("/api/admin/analytics", adminBookingTrendRoutes);
////////


/*
 * Production React frontend hosting
 *
 * Development:
 *   Vite serves the frontend on port 5173.
 *
 * Production:
 *   Express serves the compiled React application.
 */

if (
  process.env.NODE_ENV === "production" &&
  process.env.SERVE_FRONTEND === "true"
) {
  const frontendDist = path.resolve(
    __dirname,
    "../../frontend/dist"
  );

  // Serve production JavaScript, CSS and other assets.
  app.use(
    express.static(frontendDist, {
      index: false,
      etag: true,
    })
  );

  // React Router fallback for frontend page navigation.
  app.use((req, res, next) => {
    const isPageRequest =
      (req.method === "GET" ||
        req.method === "HEAD") &&
      req.accepts("html") &&
      !/^\/(api|uploads)(\/|$)/i.test(req.path) &&
      !path.extname(req.path);

    if (!isPageRequest) {
      return next();
    }

    return res.sendFile(
      path.join(frontendDist, "index.html")
    );
  });
}

// 404
app.use(notFound);

// Error handler
app.use(errorHandler);

module.exports = app;