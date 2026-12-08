const express = require("express");

const {
  submitContactMessage,
} = require("../controllers/publicContactController");

const {
  contactRateLimiter,
} = require("../middleware/contactRateLimiter");

const router = express.Router();

router.post(
  "/",
  contactRateLimiter,
  submitContactMessage
);

module.exports = router;