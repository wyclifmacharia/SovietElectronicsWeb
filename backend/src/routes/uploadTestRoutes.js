const express = require("express");

const {
  createUpload,
} = require("../config/upload");

const protectAdmin = require("../middleware/protectAdmin");

const router = express.Router();

const upload = createUpload("services");

router.post(
  "/image",
  protectAdmin,
  upload.single("image"),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Image file is required",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Image uploaded successfully",
      file: {
        filename: req.file.filename,
        path: `/uploads/services/${req.file.filename}`,
        mimetype: req.file.mimetype,
        size: req.file.size,
      },
    });
  }
);

module.exports = router;