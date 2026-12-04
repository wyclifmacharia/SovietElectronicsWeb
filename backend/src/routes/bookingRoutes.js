const express = require("express");

const {
  createBooking,
} = require("../controllers/publicBookingController");

const router = express.Router();

// Public customer booking request
router.post(
  "/",
  createBooking
);

module.exports = router;