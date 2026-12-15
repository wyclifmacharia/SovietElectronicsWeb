const {
  getPublishedWebsiteSettings,
} = require("../services/publicWebsiteSettingsService");

// =============================================
// GET PUBLIC COMPANY PROFILE
// =============================================

const getPublicWebsiteSettings = async (
  req,
  res,
  next
) => {
  try {
    // Prevent stale published data from being
    // served after an administrator unpublishes.
    res.set("Cache-Control", "no-store");

    // This endpoint does not accept filters.
    if (Object.keys(req.query).length > 0) {
      return res.status(400).json({
        success: false,
        message:
          "Query parameters are not supported",
      });
    }

    const settings =
      await getPublishedWebsiteSettings();

    if (!settings) {
      return res.status(404).json({
        success: false,
        message:
          "Published company profile not available",
      });
    }

    return res.status(200).json({
      success: true,

      message:
        "Company profile retrieved successfully",

      data: settings,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicWebsiteSettings,
};