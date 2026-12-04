const express = require("express");

const {
  listPublicServices,
  listFeaturedServices,
  showServiceBySlug,
  listServicesByCategory,
} = require("../controllers/serviceController");

const router = express.Router();

router.get("/", listPublicServices);

router.get("/featured", listFeaturedServices);

router.get(
  "/category/:categorySlug",
  listServicesByCategory
);

router.get("/:slug", showServiceBySlug);

module.exports = router;