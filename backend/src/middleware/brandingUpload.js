const multer = require("multer");

const allowedMimeTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
    fields: 0,
    parts: 1,
    fieldNameSize: 50,
  },

  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(
        new Error(
          "Only PNG, JPEG and WebP images are supported"
        )
      );
    }

    callback(null, true);
  },
}).single("image");

// ============================================
// HANDLE BRANDING FILE UPLOADS
// ============================================

const brandingUpload = (req, res, next) => {
  upload(req, res, (error) => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          success: false,
          message:
            "Image must not exceed 2 MB",
        });
      }

      return res.status(400).json({
        success: false,
        message:
          "Upload exactly one PNG, JPEG or WebP image using the field name image",
      });
    }

    if (!req.file || !req.file.buffer?.length) {
      return res.status(400).json({
        success: false,
        message:
          "An image file is required",
      });
    }

    next();
  });
};

module.exports = {
  brandingUpload,
};