const {
  rateLimit,
} = require("express-rate-limit");

const contactRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  // Count every request, even invalid requests
  // that return HTTP 400.
  skipFailedRequests: false,
  skipSuccessfulRequests: false,

  statusCode: 429,

  message: {
    success: false,
    message:
      "Too many contact requests. Please try again later.",
  },
});

module.exports = {
  contactRateLimiter,
};