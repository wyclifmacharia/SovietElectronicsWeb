const { sql, getPool } = require("../config/db");

// =============================================
// GET ALL BOOKINGS - WITH FILTERS AND PAGINATION
// =============================================

const getAllAdminBookings = async ({
  page,
  limit,
  status,
  serviceId,
  search,
}) => {
  const pool = getPool();

  const offset = (page - 1) * limit;

  const result = await pool
    .request()
    .input("status", sql.NVarChar(20), status)
    .input("serviceId", sql.BigInt, serviceId)
    .input("search", sql.NVarChar(100), search)
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .query(`
      -- Count matching bookings
      SELECT
        COUNT(*) AS totalBookings
      FROM dbo.bookings b
      WHERE
        (@status IS NULL OR b.status = @status)
        AND
        (@serviceId IS NULL OR b.service_id = @serviceId)
        AND (
          @search IS NULL
          OR CHARINDEX(@search, b.booking_reference) > 0
          OR CHARINDEX(@search, b.customer_name) > 0
          OR CHARINDEX(@search, b.customer_phone) > 0
          OR CHARINDEX(
            @search,
            ISNULL(b.customer_email, '')
          ) > 0
        );

      -- Retrieve matching bookings
      SELECT
        b.id,
        b.booking_reference,
        b.service_id,
        b.customer_name,
        b.customer_email,
        b.customer_phone,
        b.service_address,
        b.preferred_date,
        b.preferred_time,
        b.status,
        b.created_at,
        b.updated_at
      FROM dbo.bookings b
      WHERE
        (@status IS NULL OR b.status = @status)
        AND
        (@serviceId IS NULL OR b.service_id = @serviceId)
        AND (
          @search IS NULL
          OR CHARINDEX(@search, b.booking_reference) > 0
          OR CHARINDEX(@search, b.customer_name) > 0
          OR CHARINDEX(@search, b.customer_phone) > 0
          OR CHARINDEX(
            @search,
            ISNULL(b.customer_email, '')
          ) > 0
        )
      ORDER BY
        b.created_at DESC,
        b.id DESC
      OFFSET @offset ROWS
      FETCH NEXT @limit ROWS ONLY;
    `);

  const totalBookings =
    result.recordsets[0][0].totalBookings;

  const bookings = result.recordsets[1];

  return {
    bookings,
    totalBookings,
    page,
    limit,
    totalPages: Math.ceil(totalBookings / limit),
  };
};

// =============================================
// GET ONE BOOKING BY ID
// =============================================

const getAdminBookingById = async (bookingId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("bookingId", sql.BigInt, bookingId)
    .query(`
      SELECT
        b.id,
        b.booking_reference,
        b.service_id,

        b.customer_name,
        b.customer_email,
        b.customer_phone,

        b.service_address,
        b.preferred_date,
        b.preferred_time,
        b.customer_message,

        b.admin_notes,
        b.status,

        b.created_at,
        b.updated_at,
        CONVERT(
  CHAR(10), b.scheduled_date, 23
) AS scheduled_date,

CONVERT(
  CHAR(5), b.scheduled_time, 108
) AS scheduled_time,

b.assigned_staff_id,

st.full_name AS assigned_staff_name,
st.role_title AS assigned_staff_role,

b.schedule_notes,
b.schedule_updated_at,

      FROM dbo.bookings b
      LEFT JOIN dbo.booking_staff st
        ON b.assigned_staff_id = st.id
      WHERE b.id = @bookingId;
    `);
    

  return result.recordset[0] || null;
};

module.exports = {
  getAllAdminBookings,
  getAdminBookingById,
};