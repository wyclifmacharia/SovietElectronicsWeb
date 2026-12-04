const crypto = require("crypto");

const { sql, getPool } = require("../config/db");

// Generate a secure, unique-looking reference.
// SQL Server also enforces uniqueness.
const generateBookingReference = () => {
  const randomPart = crypto
    .randomBytes(12)
    .toString("hex")
    .toUpperCase();

  return `SB-${randomPart}`;
};

// Confirm that the selected service can
// currently be booked by the public.
const isServiceAvailable = async (serviceId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("serviceId", sql.BigInt, serviceId)
    .query(`
      SELECT TOP (1)
        s.id
      FROM dbo.services s
      INNER JOIN dbo.service_categories sc
        ON s.category_id = sc.id
      WHERE
        s.id = @serviceId
        AND s.is_active = 1
        AND sc.is_active = 1
    `);

  return result.recordset.length > 0;
};

// Insert a new customer booking
const createCustomerBooking = async (bookingData) => {
  const pool = getPool();

  const idempotencyKey = bookingData.idempotencyKey;

  const requestFingerprint =
    generateRequestFingerprint(bookingData);

  // First check whether this request was already processed
  const existingBooking =
    await getBookingByIdempotencyKey(
      idempotencyKey
    );

  if (existingBooking) {
    return resolveExistingBooking(
      existingBooking,
      requestFingerprint
    );
  }

  // Generate a booking reference and attempt insertion.
  // Retry only when a uniqueness collision occurs.
  for (let attempt = 0; attempt < 3; attempt++) {
    const bookingReference =
      generateBookingReference();

    try {
      const result = await pool
        .request()
        .input(
          "bookingReference",
          sql.NVarChar(40),
          bookingReference
        )
        .input(
          "idempotencyKey",
          sql.UniqueIdentifier,
          idempotencyKey
        )
        .input(
          "requestFingerprint",
          sql.Char(64),
          requestFingerprint
        )
        .input(
          "serviceId",
          sql.BigInt,
          bookingData.serviceId
        )
        .input(
          "customerName",
          sql.NVarChar(160),
          bookingData.customerName
        )
        .input(
          "customerEmail",
          sql.NVarChar(254),
          bookingData.customerEmail
        )
        .input(
          "customerPhone",
          sql.NVarChar(30),
          bookingData.customerPhone
        )
        .input(
          "serviceAddress",
          sql.NVarChar(500),
          bookingData.serviceAddress
        )
        .input(
          "preferredDate",
          sql.NVarChar(10),
          bookingData.preferredDate
        )
        .input(
          "preferredTime",
          sql.NVarChar(8),
          bookingData.preferredTime
        )
        .input(
          "customerMessage",
          sql.NVarChar(2000),
          bookingData.customerMessage
        )
        .query(`
          INSERT INTO dbo.bookings (
            booking_reference,
            idempotency_key,
            request_fingerprint,
            service_id,
            customer_name,
            customer_email,
            customer_phone,
            service_address,
            preferred_date,
            preferred_time,
            customer_message
          )

          OUTPUT
            INSERTED.id,
            INSERTED.booking_reference,
            INSERTED.status,
            INSERTED.created_at

          SELECT
            @bookingReference,
            @idempotencyKey,
            @requestFingerprint,
            @serviceId,
            @customerName,
            @customerEmail,
            @customerPhone,
            @serviceAddress,
            CONVERT(date, @preferredDate, 23),
            CONVERT(time(0), @preferredTime),
            @customerMessage

          WHERE
            @serviceId IS NULL

            OR EXISTS (
              SELECT 1
              FROM dbo.services s
              INNER JOIN dbo.service_categories sc
                ON s.category_id = sc.id
              WHERE
                s.id = @serviceId
                AND s.is_active = 1
                AND sc.is_active = 1
            )
        `);

      if (result.recordset.length === 0) {
        const error = new Error(
          "Selected service is unavailable"
        );

        error.code = "BOOKING_SERVICE_UNAVAILABLE";

        throw error;
      }

      return {
        ...result.recordset[0],
        replayed: false,
      };

    } catch (error) {
      const errorNumber =
        error.number ??
        error.originalError?.info?.number;

      const isUniqueViolation =
        errorNumber === 2601 ||
        errorNumber === 2627;

      if (!isUniqueViolation) {
        throw error;
      }

      // Another request may have inserted this key
      // while our current request was processing.
      const concurrentBooking =
        await getBookingByIdempotencyKey(
          idempotencyKey
        );

      if (concurrentBooking) {
        return resolveExistingBooking(
          concurrentBooking,
          requestFingerprint
        );
      }

      // Otherwise, retry with a new booking reference.
      if (attempt === 2) {
        throw error;
      }
    }
  }

  throw new Error(
    "Unable to create a unique booking reference"
  );
};
const getBookingByIdempotencyKey = async (
  idempotencyKey
) => {
  const pool = getPool();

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
        booking_reference,
        request_fingerprint,
        status,
        created_at
      FROM dbo.bookings
      WHERE idempotency_key = @idempotencyKey
    `);

  return result.recordset[0] || null;
};
const generateRequestFingerprint = (bookingData) => {
  const payload = {
    serviceId: bookingData.serviceId ?? null,
    customerName: bookingData.customerName,
    customerEmail: bookingData.customerEmail ?? null,
    customerPhone: bookingData.customerPhone,
    serviceAddress: bookingData.serviceAddress ?? null,
    preferredDate: bookingData.preferredDate ?? null,
    preferredTime: bookingData.preferredTime ?? null,
    customerMessage: bookingData.customerMessage ?? null,
  };

  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
};
const resolveExistingBooking = (
  booking,
  requestFingerprint
) => {
  if (
    booking.request_fingerprint !==
    requestFingerprint
  ) {
    const error = new Error(
      "Idempotency key already used for a different booking request"
    );

    error.code = "BOOKING_IDEMPOTENCY_CONFLICT";

    throw error;
  }

  return {
    ...booking,
    replayed: true,
  };
};
module.exports = {
  isServiceAvailable,
  createCustomerBooking,
    
};