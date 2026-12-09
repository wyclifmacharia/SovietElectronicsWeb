const crypto = require("crypto");

const { sql, getPool } = require("../config/db");

// ============================================
// GENERATE UNIQUE TESTIMONIAL REFERENCE
// ============================================

const generateTestimonialReference = () => {
  return (
    "TM-" +
    crypto.randomBytes(12)
      .toString("hex")
      .toUpperCase()
  );
};

// ============================================
// GENERATE REQUEST FINGERPRINT
// ============================================

const generateRequestFingerprint = (data) => {
  const normalizedData = {
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerTitle: data.customerTitle,
    customerLocation: data.customerLocation,
    rating: data.rating,
    testimonialText: data.testimonialText,
    consentToPublish: data.consentToPublish,
  };

  return crypto
    .createHash("sha256")
    .update(JSON.stringify(normalizedData))
    .digest("hex");
};

// ============================================
// FIND TESTIMONIAL BY IDEMPOTENCY KEY
// ============================================

const findExistingTestimonial = async (
  pool,
  idempotencyKey
) => {
  const result = await pool
    .request()
    .input(
      "idempotencyKey",
      sql.UniqueIdentifier,
      idempotencyKey
    )
    .query(`
      SELECT TOP (1)
        id,
        testimonial_reference AS testimonialReference,
        request_fingerprint AS requestFingerprint,
        created_at AS submittedAt
      FROM dbo.testimonials
      WHERE idempotency_key = @idempotencyKey;
    `);

  return result.recordset[0] || null;
};

// ============================================
// RESOLVE EXISTING REQUEST
// ============================================

const resolveExistingTestimonial = (
  existing,
  fingerprint
) => {
  if (
    String(existing.requestFingerprint)
      .trim()
      .toLowerCase() !== fingerprint
  ) {
    return {
      conflict: true,
      replayed: false,
      testimonial: null,
    };
  }

  return {
    conflict: false,
    replayed: true,
    testimonial: existing,
  };
};

// ============================================
// CREATE CUSTOMER TESTIMONIAL
// ============================================

const createCustomerTestimonial = async (
  data,
  idempotencyKey
) => {
  const pool = getPool();

  const fingerprint =
    generateRequestFingerprint(data);

  // STEP 1: Check whether the UUID was used.
  const existing = await findExistingTestimonial(
    pool,
    idempotencyKey
  );

  if (existing) {
    return resolveExistingTestimonial(
      existing,
      fingerprint
    );
  }

  // STEP 2: Generate new testimonial reference.
  const testimonialReference =
    generateTestimonialReference();

  try {
    const result = await pool
      .request()

      .input(
        "testimonialReference",
        sql.NVarChar(40),
        testimonialReference
      )

      .input(
        "customerName",
        sql.NVarChar(160),
        data.customerName
      )

      .input(
        "customerEmail",
        sql.NVarChar(254),
        data.customerEmail
      )

      .input(
        "customerTitle",
        sql.NVarChar(160),
        data.customerTitle
      )

      .input(
        "customerLocation",
        sql.NVarChar(160),
        data.customerLocation
      )

      .input(
        "rating",
        sql.TinyInt,
        data.rating
      )

      .input(
        "testimonialText",
        sql.NVarChar(2000),
        data.testimonialText
      )

      .input(
        "consentToPublish",
        sql.Bit,
        data.consentToPublish
      )

      .input(
        "idempotencyKey",
        sql.UniqueIdentifier,
        idempotencyKey
      )

      .input(
        "fingerprint",
        sql.Char(64),
        fingerprint
      )

      .query(`
        DECLARE @createdTestimonials TABLE
        (
          id BIGINT,
          testimonial_reference NVARCHAR(40),
          status NVARCHAR(20),
          created_at DATETIME2(3)
        );

        INSERT INTO dbo.testimonials
        (
          testimonial_reference,
          customer_name,
          customer_email,
          customer_title,
          customer_location,
          rating,
          testimonial_text,
          consent_to_publish,
          status,
          is_featured,
          source,
          idempotency_key,
          request_fingerprint
        )

        OUTPUT
          INSERTED.id,
          INSERTED.testimonial_reference,
          INSERTED.status,
          INSERTED.created_at

        INTO @createdTestimonials
        (
          id,
          testimonial_reference,
          status,
          created_at
        )

        VALUES
        (
          @testimonialReference,
          @customerName,
          @customerEmail,
          @customerTitle,
          @customerLocation,
          @rating,
          @testimonialText,
          @consentToPublish,
          N'PENDING',
          0,
          N'PUBLIC',
          @idempotencyKey,
          @fingerprint
        );

        SELECT
          id,
          testimonial_reference
            AS testimonialReference,
          status,
          created_at AS submittedAt
        FROM @createdTestimonials;
      `);

    const savedTestimonial = result.recordset[0];

    if (!savedTestimonial) {
      throw new Error(
        "Testimonial insertion returned no record"
      );
    }

    return {
      conflict: false,
      replayed: false,
      testimonial: savedTestimonial,
    };

  } catch (error) {
    // Handle concurrent requests using the same UUID.
    const errorNumber =
      error.number ??
      error.originalError?.info?.number;

    if (
      errorNumber === 2601 ||
      errorNumber === 2627
    ) {
      const concurrentTestimonial =
        await findExistingTestimonial(
          pool,
          idempotencyKey
        );

      if (concurrentTestimonial) {
        return resolveExistingTestimonial(
          concurrentTestimonial,
          fingerprint
        );
      }
    }

    throw error;
  }
};

module.exports = {
  createCustomerTestimonial,
};