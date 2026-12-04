const express = require("express");

const {
  listServices,
  addService,
    editService,
    removeService,
    changeServiceStatus,
    changeServiceFeatured
} = require("../controllers/serviceController");

const protectAdmin = require("../middleware/protectAdmin");
const { createUpload } = require("../config/upload");
const router = express.Router();
const serviceUpload = createUpload("services");
const cleanupFailedServiceUpload = require(
  "../middleware/cleanupFailedServiceUpload"
);


router.get("/", protectAdmin, listServices);
//router.post("/", protectAdmin, serviceUpload.single("image"), addService);
router.post(
  "/",
  protectAdmin,
  cleanupFailedServiceUpload,
  serviceUpload.single("image"),
  addService
);
//router.put("/:id", protectAdmin, serviceUpload.single("image"), editService);
router.put(
  "/:id",
  protectAdmin,
  cleanupFailedServiceUpload,
  serviceUpload.single("image"),
  editService
);
router.delete("/:id", protectAdmin, removeService);
router.patch("/:id/status", protectAdmin, changeServiceStatus);
router.patch("/:id/featured", protectAdmin, changeServiceFeatured);
module.exports = router;