const express = require("express");

const {
  listAdminBookings,
  getAdminBookingDetails,
} = require("../controllers/adminBookingController");
const {
  changeAdminBookingStatus,
  listAdminBookingStatusHistory,
} = require("../controllers/adminBookingStatusController");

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

module.exports = router;