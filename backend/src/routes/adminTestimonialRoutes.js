const express = require("express");

const {
  listTestimonials,
  getTestimonialDetails,
} = require("../controllers/adminTestimonialController");

const {
  updateStatus,
  updateFeatured,
  updateSortOrder,
  updateNotes,
  listModerationHistory,
} = require("../controllers/adminTestimonialModerationController");

const adminAuthModule =
  require("../middleware/protectAdmin");

const protectAdmin =
  typeof adminAuthModule === "function"
    ? adminAuthModule
    : adminAuthModule.protectAdmin;

if (typeof protectAdmin !== "function") {
  throw new Error(
    "protectAdmin middleware export was not found"
  );
}

const router = express.Router();

// All testimonial administration requires JWT.
router.use(protectAdmin);

// Existing testimonial listing.
router.get("/", listTestimonials);

// Moderation actions.
router.patch("/:id/status", updateStatus);
router.patch("/:id/featured", updateFeatured);
router.patch("/:id/sort-order", updateSortOrder);
router.patch("/:id/notes", updateNotes);

// Moderation audit history.
router.get(
  "/:id/moderation-history",
  listModerationHistory
);

// Existing individual testimonial details.
router.get("/:id", getTestimonialDetails);

module.exports = router;