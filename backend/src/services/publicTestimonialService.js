const { sql, getPool } = require("../config/db");

// Only these columns may be returned publicly.
// Never select customer_email, admin_notes,
// idempotency_key, or request_fingerprint.

const PUBLIC_COLUMNS = `
  testimonial_reference AS testimonialReference,
  customer_name AS customerName,
  customer_title AS customerTitle,
  customer_location AS customerLocation,
  rating,
  testimonial_text AS testimonialText,
  is_featured AS isFeatured,
  created_at AS createdAt
`;

// ============================================
// GET PUBLISHED TESTIMONIALS
// ============================================

const getPublicTestimonials = async ({
  page,
  limit,
  rating,
  featured,
}) => {
  const pool = getPool();

  const offset = (page - 1) * limit;

  const filters = `
    WHERE status = N'APPROVED'
      AND consent_to_publish = 1
      AND (@rating IS NULL OR rating = @rating)
      AND (
        @featured IS NULL
        OR is_featured = @featured
      )
  `;

  const createRequest = () =>
    pool.request()
      .input("rating", sql.TinyInt, rating)
      .input("featured", sql.Bit, featured);

  // Count public records matching the filters.
  const countResult = await createRequest().query(`
    SELECT COUNT(*) AS total
    FROM dbo.testimonials
    ${filters};
  `);

  const total = countResult.recordset[0].total;

  // Fetch the requested page.
  const result = await createRequest()
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .query(`
      SELECT ${PUBLIC_COLUMNS}
      FROM dbo.testimonials

      ${filters}

      ORDER BY
        sort_order ASC,
        created_at DESC,
        id DESC

      OFFSET @offset ROWS
      FETCH NEXT @limit ROWS ONLY;
    `);

  return {
    testimonials: result.recordset,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ============================================
// GET FEATURED TESTIMONIALS
// ============================================

const getFeaturedTestimonials = async (limit) => {
  const pool = getPool();

  const result = await pool.request()
    .input("limit", sql.Int, limit)
    .query(`
      SELECT TOP (@limit)
        ${PUBLIC_COLUMNS}

      FROM dbo.testimonials

      WHERE status = N'APPROVED'
        AND consent_to_publish = 1
        AND is_featured = 1

      ORDER BY
        sort_order ASC,
        created_at DESC,
        id DESC;
    `);

  return result.recordset;
};

// ============================================
// GET ONE PUBLISHED TESTIMONIAL
// ============================================

const getPublicTestimonialByReference = async (
  reference
) => {
  const pool = getPool();

  const result = await pool.request()
    .input(
      "reference",
      sql.NVarChar(40),
      reference
    )
    .query(`
      SELECT TOP (1)
        ${PUBLIC_COLUMNS}

      FROM dbo.testimonials

      WHERE testimonial_reference = @reference
        AND status = N'APPROVED'
        AND consent_to_publish = 1;
    `);

  return result.recordset[0] || null;
};

module.exports = {
  getPublicTestimonials,
  getFeaturedTestimonials,
  getPublicTestimonialByReference,
};