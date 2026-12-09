const {
  getAdminTestimonials,
  getAdminTestimonialById,
} = require("../services/adminTestimonialService");

const VALID_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
];

// =============================================
// LIST ADMIN TESTIMONIALS
// =============================================

const listTestimonials = async (req, res, next) => {
  try {
    const pageInput = req.query.page ?? "1";
    const limitInput = req.query.limit ?? "10";

    // Validate page.
    if (
      typeof pageInput !== "string" ||
      !/^[1-9]\d*$/.test(pageInput) ||
      Number(pageInput) > 1000000
    ) {
      return res.status(400).json({
        success: false,
        message: "Page must be a positive integer",
      });
    }

    // Validate limit.
    if (
      typeof limitInput !== "string" ||
      !/^[1-9]\d*$/.test(limitInput) ||
      Number(limitInput) > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Limit must be between 1 and 100",
      });
    }

    const page = Number(pageInput);
    const limit = Number(limitInput);

    // =========================================
    // STATUS FILTER
    // =========================================

    const rawStatus = req.query.status;

    if (
      rawStatus !== undefined &&
      typeof rawStatus !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid status filter",
      });
    }

    const status = rawStatus === undefined
      ? null
      : rawStatus.trim().toUpperCase();

    if (
      status !== null &&
      !VALID_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid testimonial status",
      });
    }

    // =========================================
    // RATING FILTER
    // =========================================

    const rawRating = req.query.rating;

    let rating = null;

    if (rawRating !== undefined) {
      if (
        typeof rawRating !== "string" ||
        !/^[1-5]$/.test(rawRating)
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Rating filter must be between 1 and 5",
        });
      }

      rating = Number(rawRating);
    }

    // =========================================
    // FEATURED FILTER
    // =========================================

    const rawFeatured = req.query.featured;

    let featured = null;

    if (rawFeatured !== undefined) {
      if (
        rawFeatured !== "true" &&
        rawFeatured !== "false"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Featured filter must be true or false",
        });
      }

      featured = rawFeatured === "true";
    }

    // =========================================
    // SEARCH FILTER
    // =========================================

    const rawSearch = req.query.search ?? "";

    if (
      typeof rawSearch !== "string" ||
      rawSearch.length > 120
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Search must be a string of at most 120 characters",
      });
    }

    const search = rawSearch.trim();

    // =========================================
    // FETCH TESTIMONIALS
    // =========================================

    const result = await getAdminTestimonials({
      page,
      limit,
      status,
      rating,
      featured,
      search,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    next(error);
  }
};

// =============================================
// GET SINGLE TESTIMONIAL
// =============================================

const getTestimonialDetails = async (
  req,
  res,
  next
) => {
  try {
    const id = req.params.id;

    if (
      !/^[1-9]\d*$/.test(id) ||
      !Number.isSafeInteger(Number(id))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid testimonial ID",
      });
    }

    const testimonial =
      await getAdminTestimonialById(Number(id));

    if (!testimonial) {
      return res.status(404).json({
        success: false,
        message: "Testimonial not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: testimonial,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  listTestimonials,
  getTestimonialDetails,
};