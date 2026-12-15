const {
  EDITABLE_FIELDS,
  getAdminWebsiteSettings,
  updateAdminWebsiteSettings,
  setWebsitePublication,
} = require("../services/adminWebsiteSettingsService");

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

// ============================================
// VALIDATE EMAIL
// ============================================

const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// ============================================
// VALIDATE HTTPS SOCIAL LINKS
// ============================================

const isValidSocialUrl = (value) => {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      url.hostname.includes(".") &&
      !url.username &&
      !url.password
    );

  } catch (_) {
    return false;
  }
};

// ============================================
// GET ADMIN WEBSITE SETTINGS
// ============================================

const getSettings = async (req, res, next) => {
  try {
    const settings = await getAdminWebsiteSettings();

    if (!settings) {
      return res.status(404).json({
        success: false,
        message: "Website settings not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: settings,
    });

  } catch (error) {
    next(error);
  }
};

// ============================================
// UPDATE ADMIN WEBSITE SETTINGS
// ============================================

const updateSettings = async (req, res, next) => {
  try {
    if (
      !isObject(req.body) ||
      Object.keys(req.body).length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "At least one website setting is required",
      });
    }

    const keys = Object.keys(req.body);

    const invalidFields = keys.filter(
      (key) => !hasOwn(EDITABLE_FIELDS, key)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message:
          "One or more website settings fields are not editable",
        invalidFields,
      });
    }

    const changes = {};

    for (const key of keys) {
      const config = EDITABLE_FIELDS[key];
      const rawValue = req.body[key];

      if (
        rawValue !== null &&
        typeof rawValue !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: `${key} must be a string or null`,
        });
      }

      let value =
        typeof rawValue === "string"
          ? rawValue.trim()
          : null;

      if (value === "") {
        value = null;
      }

      if (key === "businessName" && !value) {
        return res.status(400).json({
          success: false,
          message: "Business name cannot be empty",
        });
      }

      if (
        value !== null &&
        value.length > config.max
      ) {
        return res.status(400).json({
          success: false,
          message:
            `${key} must not exceed ${config.max} characters`,
        });
      }

      if (key === "contactEmail" && value) {
        value = value.toLowerCase();

        if (!isValidEmail(value)) {
          return res.status(400).json({
            success: false,
            message: "Invalid contact email address",
          });
        }
      }

      if (
        ["contactPhone", "whatsappPhone"].includes(key) &&
        value &&
        (
          !/^\+?[0-9() .-]{6,40}$/.test(value) ||
          (value.match(/\d/g) || []).length < 6
        )
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${key}`,
        });
      }

      if (
        [
          "facebookUrl",
          "instagramUrl",
          "linkedinUrl",
        ].includes(key) &&
        value &&
        !isValidSocialUrl(value)
      ) {
        return res.status(400).json({
          success: false,
          message:
            `${key} must be a valid HTTPS URL`,
        });
      }

      changes[key] = value;
    }

    const result =
      await updateAdminWebsiteSettings(changes);

    if (result.outcome === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Website settings not found",
      });
    }

    if (result.outcome === "INCOMPLETE") {
      return res.status(409).json({
        success: false,
        message:
          "Published website settings cannot become incomplete",
        missingFields: result.missingFields,
      });
    }

    return res.status(200).json({
      success: true,
      changed: result.outcome === "UPDATED",
      message:
        result.outcome === "UPDATED"
          ? "Website settings updated successfully"
          : "Website settings unchanged",
      data: result.settings,
    });

  } catch (error) {
    next(error);
  }
};

// ============================================
// CHANGE PUBLICATION STATUS
// ============================================

const updatePublication = async (
  req,
  res,
  next
) => {
  try {
    if (
      !isObject(req.body) ||
      Object.keys(req.body).length !== 1 ||
      !hasOwn(req.body, "isPublished") ||
      typeof req.body.isPublished !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "isPublished must be true or false",
      });
    }

    const result = await setWebsitePublication(
      req.body.isPublished
    );

    if (result.outcome === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Website settings not found",
      });
    }

    if (result.outcome === "INCOMPLETE") {
      return res.status(409).json({
        success: false,
        message:
          "Complete the required business profile before publishing",
        missingFields: result.missingFields,
      });
    }

    return res.status(200).json({
      success: true,
      changed: result.outcome === "UPDATED",
      message:
        result.outcome === "UPDATED"
          ? "Website publication status updated"
          : "Website publication status unchanged",
      data: result.settings,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings,
  updatePublication,
};