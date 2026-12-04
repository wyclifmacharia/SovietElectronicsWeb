const express = require("express");

const {
  listGalleryImages,
  addGalleryImage,
    editGalleryImage,
    changeGalleryImage,
    removeGalleryImage,
    changeGalleryVisibility,
    changeGalleryFeatured
} = require("../controllers/galleryController");

const protectAdmin = require(
  "../middleware/protectAdmin"
);

const { createUpload } = require("../config/upload");

const router = express.Router();

const galleryUpload = createUpload("gallery");

// List gallery images
router.get(
  "/",
  protectAdmin,
  listGalleryImages
);

// Upload gallery image
router.post(
  "/",
  protectAdmin,
  galleryUpload.single("image"),
  addGalleryImage
);
// Edit gallery image metadata
router.put(
  "/:id",
  protectAdmin,
  editGalleryImage
);
// Change gallery image file
router.patch(
  "/:id/image",
  protectAdmin,
  galleryUpload.single("image"),
  changeGalleryImage
);
// Change gallery image file
router.delete(
  "/:id",
  protectAdmin,
  removeGalleryImage
);
// Change gallery image visibility
router.patch(
  "/:id/visibility",
  protectAdmin,
  changeGalleryVisibility
);
// Change gallery image featured status
router.patch(
  "/:id/featured",
  protectAdmin,
  changeGalleryFeatured
);
module.exports = router;