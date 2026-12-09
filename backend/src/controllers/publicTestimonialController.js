const {
  createCustomerTestimonial,
} = require("../services/testimonialService");

// ============================================
// VALIDATION HELPERS
// ============================================

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const isValidUuidV4 = (value) => {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      .test(value)
  );
};

const isValidBody = (body) => {
  return (
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body)
  );
};

// ============================================
// SUBMIT CUSTOMER TESTIMONIAL
// ============================================

const submitTestimonial = async (
  req,
  res,
  next
) => {
  try {
    // Require a valid request UUID.
    const idempotencyKey =
      req.get("Idempotency-Key");

    if (!isValidUuidV4(idempotencyKey)) {
      return res.status(400).json({
        success: false,
        message:
          "A valid UUID v4 Idempotency-Key header is required",
      });
    }

    if (!isValidBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: "A valid JSON object is required",
      });
    }

    const {
      customerName,
      customerEmail,
      customerTitle,
      customerLocation,
      rating,
      testimonialText,
      consentToPublish,
    } = req.body;

    // Validate customer name.
    if (
      typeof customerName !== "string" ||
      !customerName.trim() ||
      customerName.trim().length > 160
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Customer name is required and must not exceed 160 characters",
      });
    }

    // Validate rating.
    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Rating must be a whole number between 1 and 5",
      });
    }

    // Validate testimonial text.
    if (
      typeof testimonialText !== "string" ||
      testimonialText.trim().length < 10 ||
      testimonialText.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Testimonial text must contain 10 to 2000 characters",
      });
    }

    // Explicit consent is required.
    if (consentToPublish !== true) {
      return res.status(400).json({
        success: false,
        message:
          "Consent to publish the testimonial is required",
      });
    }

    // Validate optional text fields.
    const optionalFields = [
      ["Customer email", customerEmail, 254],
      ["Customer title", customerTitle, 160],
      ["Customer location", customerLocation, 160],
    ];

    for (const [
      label,
      value,
      maximum
    ] of optionalFields) {

      if (
        value !== undefined &&
        value !== null &&
        (
          typeof value !== "string" ||
          value.trim().length > maximum
        )
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${label.toLowerCase()}`,
        });
      }
    }

    const normalizedEmail =
      typeof customerEmail === "string"
        ? customerEmail.trim().toLowerCase()
        : "";

    if (
      normalizedEmail &&
      !isValidEmail(normalizedEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer email address",
      });
    }

    // Only allow public testimonial fields.
    const testimonialData = {
      customerName: customerName.trim(),

      customerEmail:
        normalizedEmail || null,

      customerTitle:
        typeof customerTitle === "string"
          ? customerTitle.trim() || null
          : null,

      customerLocation:
        typeof customerLocation === "string"
          ? customerLocation.trim() || null
          : null,

      rating,

      testimonialText:
        testimonialText.trim(),

      consentToPublish: true,
    };

    const result =
      await createCustomerTestimonial(
        testimonialData,
        idempotencyKey
      );

    // Same UUID with different testimonial details.
    if (result.conflict) {
      return res.status(409).json({
        success: false,
        message:
          "Idempotency key already used for a different testimonial",
      });
    }

    // Same UUID with identical details.
    if (result.replayed) {
      return res.status(200).json({
        success: true,
        replayed: true,
        message:
          "Testimonial already received",
        data: {
          testimonialReference:
            result.testimonial.testimonialReference,

          status: "PENDING",

          submittedAt:
            result.testimonial.submittedAt,
        },
      });
    }

    // First successful submission.
    return res.status(201).json({
      success: true,
      replayed: false,

      message:
        "Thank you for your review. Your testimonial has been submitted for approval.",

      data: {
        testimonialReference:
          result.testimonial.testimonialReference,

        status:
          result.testimonial.status,

        submittedAt:
          result.testimonial.submittedAt,
      },
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitTestimonial,
};