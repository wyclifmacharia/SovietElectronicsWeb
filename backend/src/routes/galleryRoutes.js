const express = require("express");

const {
  listPublicGalleryImages,
  listPublicFeaturedGalleryImages,
    listPublicGalleryImagesByProject
} = require("../controllers/publicGalleryController");

const router = express.Router();

// GET /api/gallery
router.get(
  "/",
  listPublicGalleryImages
);

// GET /api/gallery/featured
router.get(
  "/featured",
  listPublicFeaturedGalleryImages
);

// GET /api/gallery/projects/:projectSlug
router.get(
  "/projects/:projectSlug",
  listPublicGalleryImagesByProject
);

module.exports = router;