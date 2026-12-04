const express = require("express");

const {
  listPublicCategories,
} = require("../controllers/serviceCategoryController");

const router = express.Router();

router.get("/", listPublicCategories);

module.exports = router;