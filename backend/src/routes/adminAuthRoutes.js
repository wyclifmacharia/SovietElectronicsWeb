const express = require("express");
const authorizeRoles = require("../middleware/authorizeRoles");

const {
  loginAdmin,
  getCurrentAdmin,
  logoutAdmin,
} = require("../controllers/adminAuthController");

const protectAdmin = require("../middleware/protectAdmin");

const router = express.Router();

// Public admin authentication route
router.post("/login", loginAdmin);
router.post("/logout",protectAdmin,logoutAdmin
);

// Protected admin authentication route
router.get("/me", protectAdmin, getCurrentAdmin);

module.exports = router;