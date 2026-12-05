const express = require("express");

const {
  listAdminBookings,
  getAdminBookingDetails,
} = require("../controllers/adminBookingController");
const {
  changeAdminBookingStatus,
  listAdminBookingStatusHistory,
} = require("../controllers/adminBookingStatusController");
const {
  changeBookingSchedule,
  listBookingScheduleHistory,
} = require(
  "../controllers/adminBookingScheduleController"
);
const protectAdmin = require(
  "../middleware/protectAdmin"
);

const router = express.Router();

// GET all bookings
router.get(
  "/",
  protectAdmin,
  listAdminBookings
);

// GET one booking
router.get(
  "/:id",
  protectAdmin,
  getAdminBookingDetails
);

// PATCH booking status
router.patch(
  "/:id/status",
  protectAdmin,
  changeAdminBookingStatus
);

// GET status history
router.get(
  "/:id/status-history",
  protectAdmin,
  listAdminBookingStatusHistory
);
// Schedule or reschedule a booking.
router.patch(
  "/:id/schedule",
  protectAdmin,
  changeBookingSchedule
);

// View scheduling history.
router.get(
  "/:id/schedule-history",
  protectAdmin,
  listBookingScheduleHistory
);

module.exports = router;