const { sql, getPool } = require("../config/db");

// ==========================================
// GET ADMIN CONTACT MESSAGES
// ==========================================

const getAdminContactMessages = async ({
  page,
  limit,
  status,
  search,
}) => {
  const pool = getPool();

  const offset = (page - 1) * limit;

  // Escape SQL LIKE wildcard characters so
  // search input is treated as literal text.
  const searchTerm = search
    ? `%${search.replace(/[~%_\[]/g, (char) => `~${char}`)}%`
    : null;

  const createRequest = () =>
    pool
      .request()
      .input("status", sql.NVarChar(20), status)
      .input("searchTerm", sql.NVarChar(300), searchTerm);

  // ========================================
  // COUNT MATCHING MESSAGES
  // ========================================

  const countResult = await createRequest().query(`
    SELECT COUNT(*) AS total
    FROM dbo.contact_messages
    WHERE
      (@status IS NULL OR status = @status)
      AND
      (
        @searchTerm IS NULL
        OR message_reference LIKE @searchTerm ESCAPE '~'
        OR full_name LIKE @searchTerm ESCAPE '~'
        OR email LIKE @searchTerm ESCAPE '~'
        OR subject LIKE @searchTerm ESCAPE '~'
      );
  `);

  const total = countResult.recordset[0].total;

  // ========================================
  // FETCH PAGINATED MESSAGES
  // ========================================

  const result = await createRequest()
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .query(`
      SELECT
        id,
        message_reference AS messageReference,
        full_name AS fullName,
        email,
        phone,
        subject,
        LEFT(message_body, 180) AS messagePreview,
        status,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM dbo.contact_messages
      WHERE
        (@status IS NULL OR status = @status)
        AND
        (
          @searchTerm IS NULL
          OR message_reference LIKE @searchTerm ESCAPE '~'
          OR full_name LIKE @searchTerm ESCAPE '~'
          OR email LIKE @searchTerm ESCAPE '~'
          OR subject LIKE @searchTerm ESCAPE '~'
        )
      ORDER BY created_at DESC, id DESC
      OFFSET @offset ROWS
      FETCH NEXT @limit ROWS ONLY;
    `);

  return {
    messages: result.recordset,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ==========================================
// GET SINGLE CONTACT MESSAGE
// ==========================================

const getAdminContactMessageById = async (id) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("id", sql.BigInt, id)
    .query(`
      SELECT
        id,
        message_reference AS messageReference,
        full_name AS fullName,
        email,
        phone,
        subject,
        message_body AS message,
        status,
        admin_notes AS adminNotes,
        replied_at AS repliedAt,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM dbo.contact_messages
      WHERE id = @id;
    `);

  return result.recordset[0] || null;
};

module.exports = {
  getAdminContactMessages,
  getAdminContactMessageById,
};