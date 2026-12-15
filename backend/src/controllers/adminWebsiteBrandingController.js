const {
  replaceBrandImage,
  deleteBrandImage,
} = require("../services/websiteBrandingService");

// ============================================
// ERROR HANDLING
// ============================================

const handleBrandingError = (
  error,
  res,
  next
) => {
  if (error.code === "INVALID_BRANDING_IMAGE") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error.code === "SETTINGS_NOT_FOUND") {
    return res.status(404).json({
      success: false,
      message: "Website settings not found",
    });
  }

  next(error);
};

// ============================================
// UPLOAD LOGO OR FAVICON
// ============================================

const createUploadHandler = (kind) => {
  return async (req, res, next) => {
    try {
      const result = await replaceBrandImage(
        kind,
        req.file.buffer
      );

      return res.status(200).json({
        success: true,
        message:
          `${kind} uploaded successfully`,
        data: {
          imageUrl: result.imageUrl,
          ...result.settings,
        },
      });

    } catch (error) {
      return handleBrandingError(
        error,
        res,
        next
      );
    }
  };
};

// ============================================
// DELETE LOGO OR FAVICON
// ============================================

const createDeleteHandler = (kind) => {
  return async (req, res, next) => {
    try {
      const result = await deleteBrandImage(kind);

      if (result.outcome === "NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Website settings not found",
        });
      }

      return res.status(200).json({
        success: true,
        changed: result.outcome === "UPDATED",
        message:
          result.outcome === "UPDATED"
            ? `${kind} removed successfully`
            : `${kind} already removed`,
        data: result.settings,
      });

    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  uploadLogo: createUploadHandler("logo"),
  uploadFavicon: createUploadHandler("favicon"),
  deleteLogo: createDeleteHandler("logo"),
  deleteFavicon: createDeleteHandler("favicon"),
};