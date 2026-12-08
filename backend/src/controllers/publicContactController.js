const {
  createContactMessage,
} = require("../services/contactService");

// ========================================
// VALIDATION HELPERS
// ========================================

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

// ========================================
// SUBMIT CUSTOMER CONTACT MESSAGE
// ========================================

const submitContactMessage = async (
  req,
  res,
  next
) => {
  try {
    // Require a valid idempotency key.
    const idempotencyKey =
      req.get("Idempotency-Key");

    if (!isValidUuidV4(idempotencyKey)) {
      return res.status(400).json({
        success: false,
        message:
          "A valid UUID v4 Idempotency-Key header is required",
      });
    }

    const body = req.body;

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid JSON object is required",
      });
    }

    const {
      fullName,
      email,
      phone,
      subject,
      message,
    } = body;

    const requiredFields = [
      ["Full name", fullName, 160],
      ["Email", email, 254],
      ["Subject", subject, 200],
      ["Message", message, 4000],
    ];

    for (const [
      label,
      value,
      maxLength
    ] of requiredFields) {

      if (
        typeof value !== "string" ||
        !value.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: `${label} is required`,
        });
      }

      if (value.trim().length > maxLength) {
        return res.status(400).json({
          success: false,
          message:
            `${label} exceeds ${maxLength} characters`,
        });
      }
    }

    const normalizedEmail =
      email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    if (
      phone !== undefined &&
      phone !== null &&
      (
        typeof phone !== "string" ||
        phone.trim().length > 40
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid phone number",
      });
    }

    const contactData = {
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone:
        typeof phone === "string"
          ? phone.trim() || null
          : null,
      subject: subject.trim(),
      message: message.trim(),
    };

    const result = await createContactMessage(
      contactData,
      idempotencyKey
    );

    // Same key, different payload.
    if (result.conflict) {
      return res.status(409).json({
        success: false,
        message:
          "Idempotency key already used for a different contact message",
      });
    }

    // Same key, identical payload.
    if (result.replayed) {
      return res.status(200).json({
        success: true,
        replayed: true,
        message:
          "Contact message already received",
        data: {
          messageReference:
            result.message.messageReference,
          status: result.message.status,
          submittedAt:
            result.message.createdAt,
        },
      });
    }

    // First successful submission.
    return res.status(201).json({
      success: true,
      replayed: false,
      message:
        "Your message has been received successfully.",
      data: {
        messageReference:
          result.message.messageReference,
        status: result.message.status,
        submittedAt:
          result.message.createdAt,
      },
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitContactMessage,
};