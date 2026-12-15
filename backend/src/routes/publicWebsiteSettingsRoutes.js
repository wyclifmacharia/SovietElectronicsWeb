const express = require("express");

const {
  getPublicWebsiteSettings,
} = require("../controllers/publicWebsiteSettingsController");

const router = express.Router();

// =============================================
// PUBLIC COMPANY PROFILE
// =============================================

router.get("/", getPublicWebsiteSettings);

module.exports = router;