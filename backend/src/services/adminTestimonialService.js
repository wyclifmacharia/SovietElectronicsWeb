const { sql, getPool } = require("../config/db");

// =============================================
// GET ADMIN TESTIMONIALS
// =============================================

const getAdminTestimonials = async ({
  page,
  limit,
  status,
  rating,
  featured,
  search,
}) => {
  const pool = getPool();

  const offset = (page - 1) * limit;

  // Escape LIKE wildcard characters.
  const searchPattern = search
    ? `%${search.replace(
        /[~%_\[]/g,
        (char) => `~${char}`
      )}%`
    : null;

  // Create a fresh request for each query.
  const createRequest = () =>
    pool
      .request()
      .input(
        "status",
        sql.NVarChar(20),
        status
      )
      .input(
        "rating",
        sql.TinyInt,
        rating
      )
      .input(
        "featured",
        sql.Bit,
        featured
      )
      .input(
        "searchPattern",
        sql.NVarChar(300),
        searchPattern
      );

  // =========================================
  // SHARED FILTER CONDITIONS
  // =========================================

  const whereClause = `
    WHERE
      (@status IS NULL OR status = @status)

      AND (@rating IS NULL OR rating = @rating)

      AND (
        @featured IS NULL
        OR is_featured = @featured
      )

      AND (
        @searchPattern IS NULL

        OR testimonial_reference
          LIKE @searchPattern ESCAPE '~'

        OR customer_name
          LIKE @searchPattern ESCAPE '~'

        OR customer_email
          LIKE @searchPattern ESCAPE '~'

        OR customer_title
          LIKE @searchPattern ESCAPE '~'

        OR customer_location
          LIKE @searchPattern ESCAPE '~'

        OR testimonial_text
          LIKE @searchPattern ESCAPE '~'
      )
  `;

  // =========================================
  // COUNT MATCHING TESTIMONIALS
  // =========================================

  const countResult = await createRequest().query(`
    SELECT COUNT(*) AS total
    FROM dbo.testimonials
    ${whereClause};
  `);

  const total = countResult.recordset[0].total;

  // =========================================
  // FETCH PAGINATED TESTIMONIALS
  // =========================================

  const result = await createRequest()
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .query(`
      SELECT
        id,

        testimonial_reference
          AS testimonialReference,

        customer_name AS customerName,
        customer_email AS customerEmail,
        customer_title AS customerTitle,
        customer_location AS customerLocation,

        rating,

        LEFT(testimonial_text, 180)
          AS testimonialPreview,

        status,

        is_featured AS isFeatured,

        consent_to_publish AS consentToPublish,

        source,

        approved_at AS approvedAt,

        created_at AS createdAt,

        updated_at AS updatedAt

      FROM dbo.testimonials

      ${whereClause}

      ORDER BY created_at DESC, id DESC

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

// =============================================
// GET SINGLE TESTIMONIAL DETAILS
// =============================================

const getAdminTestimonialById = async (id) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("id", sql.BigInt, id)
    .query(`
      SELECT
        id,

        testimonial_reference
          AS testimonialReference,

        customer_name AS customerName,
        customer_email AS customerEmail,
        customer_title AS customerTitle,
        customer_location AS customerLocation,

        rating,

        testimonial_text AS testimonialText,

        status,

        is_featured AS isFeatured,

        sort_order AS sortOrder,

        consent_to_publish AS consentToPublish,

        admin_notes AS adminNotes,

        source,

        approved_at AS approvedAt,

        created_at AS createdAt,

        updated_at AS updatedAt

      FROM dbo.testimonials

      WHERE id = @id;
    `);

  return result.recordset[0] || null;
};

module.exports = {
  getAdminTestimonials,
  getAdminTestimonialById,
};