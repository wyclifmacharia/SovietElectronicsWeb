const express = require("express");

const protectAdmin = require(
  "../middleware/protectAdmin"
);

const {
  processOneBookingNotification,
} = require(
  "../controllers/adminBookingNotificationController"
);

const router = express.Router();

router.post(
  "/process-one",
  protectAdmin,
  processOneBookingNotification
);

module.exports = router;