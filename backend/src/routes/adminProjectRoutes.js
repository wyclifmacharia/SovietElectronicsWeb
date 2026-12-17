const express = require("express");
const { createUpload } = require("../config/upload");
const cleanupFailedProjectUpload = require("../middleware/cleanupFailedProjectUpload");
const projectUpload = createUpload("projects");

const optimizeUploadedImage = require(
  "../middleware/optimizeUploadedImage"
);
const {
  listProjects,
  addProject,
  editProject,
  removeProject,
  uploadProjectCoverImage,
  changeProjectStatus,
  changeProjectFeatured,
  changeProjectVisibility
} = require("../controllers/projectController");

const protectAdmin = require("../middleware/protectAdmin");

const router = express.Router();

router.get("/", protectAdmin, listProjects);

router.post("/", protectAdmin, addProject);
router.put("/:id", protectAdmin, editProject);
router.delete("/:id", protectAdmin, removeProject);
// Upload project cover image
router.patch(
  "/:id/cover-image",
  protectAdmin,
  cleanupFailedProjectUpload,
  projectUpload.single("image"),
  optimizeUploadedImage,
  uploadProjectCoverImage
);
router.patch("/:id/status", protectAdmin, changeProjectStatus);
router.patch("/:id/featured", protectAdmin, changeProjectFeatured);
router.patch("/:id/visibility", protectAdmin, changeProjectVisibility);


module.exports = router;