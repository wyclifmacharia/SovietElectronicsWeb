const express = require("express");

const {
  getAdminDashboard,
} = require("../controllers/adminDashboardController");

const protectAdmin = require("../middleware/protectAdmin");

const router = express.Router();

router.get("/", protectAdmin, getAdminDashboard);

module.exports = router;