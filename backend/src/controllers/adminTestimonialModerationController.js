const {
  applyTestimonialModeration,
  getTestimonialModerationHistory,
} = require("../services/testimonialModerationService");

const VALID_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
];

const isValidId = (id) =>
  /^[1-9]\d*$/.test(id) &&
  Number.isSafeInteger(Number(id));

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

// ============================================
// VALIDATE AND EXECUTE MODERATION ACTION
// ============================================

const createModerationHandler = (
  changeType,
  fieldName
) => {
  return async (req, res, next) => {
    try {
      const id = req.params.id;

      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid testimonial ID",
        });
      }

      if (!isObject(req.body)) {
        return res.status(400).json({
          success: false,
          message: "A JSON object is required",
        });
      }

      const changeNote = req.body.changeNote;

      if (
        typeof changeNote !== "string" ||
        !changeNote.trim() ||
        changeNote.trim().length > 1000
      ) {
        return res.status(400).json({
          success: false,
          message:
            "A changeNote of 1 to 1000 characters is required",
        });
      }

      let value = req.body[fieldName];

      // Validate status.
      if (changeType === "STATUS") {
        if (
          typeof value !== "string" ||
          !VALID_STATUSES.includes(value)
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid testimonial status",
          });
        }
      }

      // Validate featured flag.
      if (changeType === "FEATURED") {
        if (typeof value !== "boolean") {
          return res.status(400).json({
            success: false,
            message: "isFeatured must be true or false",
          });
        }
      }

      // Validate display order.
      if (changeType === "SORT_ORDER") {
        if (
          !Number.isInteger(value) ||
          value < 0 ||
          value > 100000
        ) {
          return res.status(400).json({
            success: false,
            message:
              "sortOrder must be an integer from 0 to 100000",
          });
        }
      }

      // Validate internal notes.
      if (changeType === "NOTES") {
        if (
          value !== null &&
          typeof value !== "string"
        ) {
          return res.status(400).json({
            success: false,
            message:
              "adminNotes must be a string or null",
          });
        }

        if (
          typeof value === "string" &&
          value.trim().length > 2000
        ) {
          return res.status(400).json({
            success: false,
            message:
              "adminNotes must not exceed 2000 characters",
          });
        }

        value = typeof value === "string"
          ? value.trim() || null
          : null;
      }

      // Use the administrator identity if exposed
      // by the existing JWT middleware.
      const actorId =
        req.admin?.id ??
        req.admin?.adminId ??
        req.user?.id ??
        null;

      const result = await applyTestimonialModeration({
        id: Number(id),
        changeType,
        value,
        changeNote: changeNote.trim(),
        changedBy:
          actorId === null
            ? null
            : String(actorId).slice(0, 150),
      });

      if (result.outcome === "NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Testimonial not found",
        });
      }

      if (result.outcome === "CONFLICT") {
        return res.status(409).json({
          success: false,
          message: result.reason,
          currentStatus: result.currentStatus,
          allowedTransitions: result.allowedTransitions,
        });
      }

      if (result.outcome === "UNCHANGED") {
        return res.status(200).json({
          success: true,
          changed: false,
          message: "Testimonial already has this value",
          data: result.testimonial,
        });
      }

      return res.status(200).json({
        success: true,
        changed: true,
        message: "Testimonial moderation updated",
        data: result.testimonial,
      });

    } catch (error) {
      next(error);
    }
  };
};

const updateStatus = createModerationHandler(
  "STATUS",
  "status"
);

const updateFeatured = createModerationHandler(
  "FEATURED",
  "isFeatured"
);

const updateSortOrder = createModerationHandler(
  "SORT_ORDER",
  "sortOrder"
);

const updateNotes = createModerationHandler(
  "NOTES",
  "adminNotes"
);

// ============================================
// GET MODERATION AUDIT HISTORY
// ============================================

const listModerationHistory = async (
  req,
  res,
  next
) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid testimonial ID",
      });
    }

    const history =
      await getTestimonialModerationHistory(
        Number(req.params.id)
      );

    if (history === null) {
      return res.status(404).json({
        success: false,
        message: "Testimonial not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: history,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateStatus,
  updateFeatured,
  updateSortOrder,
  updateNotes,
  listModerationHistory,
};