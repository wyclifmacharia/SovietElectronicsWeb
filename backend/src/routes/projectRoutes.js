const express = require("express");

const {
  listPublicProjects,
  listPublicFeaturedProjects,
  listPublicProjectsByCategory,
  showPublicProjectBySlug,
} = require("../controllers/publicProjectController");

const router = express.Router();

// All published projects
router.get("/", listPublicProjects);

// Published featured projects
router.get(
  "/featured",
  listPublicFeaturedProjects
);

// Published projects by category
router.get(
  "/category/:categorySlug",
  listPublicProjectsByCategory
);
// Published project by slug
router.get(
  "/:slug",
  showPublicProjectBySlug
);

module.exports = router;