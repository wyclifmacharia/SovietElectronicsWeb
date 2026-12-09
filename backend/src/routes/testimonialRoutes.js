const express = require("express");

const {
  submitTestimonial,
} = require("../controllers/publicTestimonialController");

const {
  testimonialRateLimiter,
} = require("../middleware/testimonialRateLimiter");

const {
  listPublicTestimonials,
  listFeaturedTestimonials,
  getPublicTestimonialDetails,
} = require("../controllers/publicTestimonialReadController");

const router = express.Router();

// ============================================
// PUBLIC READ-ONLY ENDPOINTS
// ============================================

// List approved testimonials.
router.get("/", listPublicTestimonials);

// Featured route must come before
// the dynamic testimonial reference route.
router.get(
  "/featured",
  listFeaturedTestimonials
);

// Retrieve one published testimonial.
router.get(
  "/:reference",
  getPublicTestimonialDetails
);

// ============================================
// EXISTING PUBLIC SUBMISSION ENDPOINT
// ============================================

// Keep spam protection on POST requests.
router.post(
  "/",
  testimonialRateLimiter,
  submitTestimonial
);

module.exports = router;