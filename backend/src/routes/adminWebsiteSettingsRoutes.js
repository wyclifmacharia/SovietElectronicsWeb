const express = require("express");

const {
  getSettings,
  updateSettings,
  updatePublication,
} = require("../controllers/adminWebsiteSettingsController");

const {
  uploadLogo,
  uploadFavicon,
  deleteLogo,
  deleteFavicon,
} = require("../controllers/adminWebsiteBrandingController");

const {
  brandingUpload,
} = require("../middleware/brandingUpload");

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

// All routes require administrator authentication.
router.use(protectAdmin);

// Existing website settings APIs.
router.get("/", getSettings);
router.patch("/", updateSettings);
router.patch("/publication", updatePublication);

// Upload or replace logo.
router.put("/logo", brandingUpload, uploadLogo);

// Remove logo.
router.delete("/logo", deleteLogo);

// Upload or replace favicon.
router.put(
  "/favicon",
  brandingUpload,
  uploadFavicon
);

// Remove favicon.
router.delete("/favicon", deleteFavicon);

module.exports = router;