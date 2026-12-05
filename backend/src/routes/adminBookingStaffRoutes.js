const express = require("express");

const protectAdmin = require(
  "../middleware/protectAdmin"
);

const {
  listActiveBookingStaff,
} = require(
  "../controllers/adminBookingScheduleController"
);

const router = express.Router();

router.get(
  "/",
  protectAdmin,
  listActiveBookingStaff
);

module.exports = router;