const {
  getPublicTestimonials,
  getFeaturedTestimonials,
  getPublicTestimonialByReference,
} = require("../services/publicTestimonialService");

// ============================================
// VALIDATE PAGINATION NUMBERS
// ============================================

const parsePositiveInteger = (
  value,
  defaultValue,
  maximum
) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value)
  ) {
    return null;
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number > maximum
  ) {
    return null;
  }

  return number;
};

// ============================================
// LIST PUBLISHED TESTIMONIALS
// ============================================

const listPublicTestimonials = async (
  req,
  res,
  next
) => {
  try {
    // Reject unsupported public filters.
    const allowedParameters = new Set([
      "page",
      "limit",
      "rating",
      "featured",
    ]);

    const unsupported = Object.keys(req.query)
      .filter((key) => !allowedParameters.has(key));

    if (unsupported.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Unsupported testimonial query parameter",
      });
    }

    const page = parsePositiveInteger(
      req.query.page,
      1,
      100000
    );

    const limit = parsePositiveInteger(
      req.query.limit,
      10,
      20
    );

    if (page === null || limit === null) {
      return res.status(400).json({
        success: false,
        message:
          "Page must be between 1 and 100000; limit must be between 1 and 20",
      });
    }

    // Rating is optional.
    let rating = null;

    if (req.query.rating !== undefined) {
      if (
        typeof req.query.rating !== "string" ||
        !/^[1-5]$/.test(req.query.rating)
      ) {
        return res.status(400).json({
          success: false,
          message: "Rating must be between 1 and 5",
        });
      }

      rating = Number(req.query.rating);
    }

    // Featured is optional.
    let featured = null;

    if (req.query.featured !== undefined) {
      if (
        req.query.featured !== "true" &&
        req.query.featured !== "false"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Featured must be true or false",
        });
      }

      featured = req.query.featured === "true";
    }

    const result = await getPublicTestimonials({
      page,
      limit,
      rating,
      featured,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    next(error);
  }
};

// ============================================
// LIST FEATURED TESTIMONIALS
// ============================================

const listFeaturedTestimonials = async (
  req,
  res,
  next
) => {
  try {
    if (
      Object.keys(req.query).some(
        (key) => key !== "limit"
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Only the limit parameter is supported",
      });
    }

    const limit = parsePositiveInteger(
      req.query.limit,
      6,
      12
    );

    if (limit === null) {
      return res.status(400).json({
        success: false,
        message:
          "Featured limit must be between 1 and 12",
      });
    }

    const testimonials =
      await getFeaturedTestimonials(limit);

    return res.status(200).json({
      success: true,
      data: {
        testimonials,
        count: testimonials.length,
      },
    });

  } catch (error) {
    next(error);
  }
};

// ============================================
// GET PUBLISHED TESTIMONIAL DETAILS
// ============================================

const getPublicTestimonialDetails = async (
  req,
  res,
  next
) => {
  try {
    const reference = req.params.reference;

    // Public-generated references are
    // TM- followed by 24 hexadecimal characters.
    if (
      typeof reference !== "string" ||
      !/^TM-[A-F0-9]{24}$/i.test(reference)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid testimonial reference",
      });
    }

    const testimonial =
      await getPublicTestimonialByReference(
        reference.toUpperCase()
      );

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
  listPublicTestimonials,
  listFeaturedTestimonials,
  getPublicTestimonialDetails,
};