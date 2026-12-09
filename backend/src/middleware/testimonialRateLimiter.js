const {
  rateLimit,
} = require("express-rate-limit");

// ============================================
// PUBLIC TESTIMONIAL RATE LIMITER
// ============================================

const testimonialRateLimiter = rateLimit({
  // Fifteen-minute request window.
  windowMs: 15 * 60 * 1000,

  // Ten requests per client IP.
  limit: 10,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  // Count successful and failed requests.
  skipFailedRequests: false,
  skipSuccessfulRequests: false,

  statusCode: 429,

  message: {
    success: false,
    message:
      "Too many testimonial requests. Please try again later.",
  },
});

module.exports = {
  testimonialRateLimiter,
};