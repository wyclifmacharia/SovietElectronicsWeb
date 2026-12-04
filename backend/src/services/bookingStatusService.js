const { sql, getPool } = require("../config/db");

// =============================================
// UPDATE BOOKING STATUS WITH TRANSACTION
// =============================================

const updateBookingStatus = async (
  bookingId,
  newStatus,
  note
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("bookingId", sql.BigInt, bookingId)
    .input("newStatus", sql.NVarChar(20), newStatus)
    .input("note", sql.NVarChar(500), note)
    .query(`
      SET NOCOUNT ON;
      SET XACT_ABORT ON;

      BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @currentStatus NVARCHAR(20);

        -- Lock this booking until the transaction finishes.
        SELECT @currentStatus = status
        FROM dbo.bookings WITH (UPDLOCK, HOLDLOCK)
        WHERE id = @bookingId;

        -- Booking does not exist.
        IF @currentStatus IS NULL
        BEGIN
          ROLLBACK TRANSACTION;

          SELECT
            CAST('NOT_FOUND' AS NVARCHAR(30))
              AS outcome;

          RETURN;
        END;

        -- Repeating the current status is a no-op.
        IF @currentStatus = @newStatus
        BEGIN
          SELECT
            CAST('UNCHANGED' AS NVARCHAR(30))
              AS outcome,
            b.id,
            b.booking_reference,
            @currentStatus AS previous_status,
            b.status,
            b.updated_at
          FROM dbo.bookings b
          WHERE b.id = @bookingId;

          COMMIT TRANSACTION;
          RETURN;
        END;

        -- Enforce allowed status transitions.
        IF NOT (
          (
            @currentStatus = 'NEW'
            AND @newStatus IN (
              'CONFIRMED',
              'CANCELLED'
            )
          )
          OR
          (
            @currentStatus = 'CONFIRMED'
            AND @newStatus IN (
              'IN_PROGRESS',
              'CANCELLED'
            )
          )
          OR
          (
            @currentStatus = 'IN_PROGRESS'
            AND @newStatus = 'COMPLETED'
          )
        )
        BEGIN
          ROLLBACK TRANSACTION;

          SELECT
            CAST('INVALID_TRANSITION' AS NVARCHAR(30))
              AS outcome,
            @currentStatus AS current_status,
            @newStatus AS requested_status;

          RETURN;
        END;

        -- Update the booking.
        UPDATE dbo.bookings
        SET
          status = @newStatus,
          updated_at = SYSUTCDATETIME()
        WHERE id = @bookingId;

        -- Record the transition in the same transaction.
        INSERT INTO dbo.booking_status_history (
          booking_id,
          old_status,
          new_status,
          change_note
        )
        VALUES (
          @bookingId,
          @currentStatus,
          @newStatus,
          @note
        );

        -- Prepare response.
        SELECT
          CAST('UPDATED' AS NVARCHAR(30))
            AS outcome,
          b.id,
          b.booking_reference,
          @currentStatus AS previous_status,
          b.status,
          b.updated_at
        FROM dbo.bookings b
        WHERE b.id = @bookingId;

        COMMIT TRANSACTION;

      END TRY
      BEGIN CATCH
        IF @@TRANCOUNT > 0
          ROLLBACK TRANSACTION;

        THROW;
      END CATCH;
    `);

  return result.recordset[0];
};

// =============================================
// GET BOOKING STATUS HISTORY
// =============================================

const getBookingStatusHistory = async (bookingId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("bookingId", sql.BigInt, bookingId)
    .query(`
      SELECT
        id,
        booking_reference,
        status
      FROM dbo.bookings
      WHERE id = @bookingId;

      SELECT
        id,
        booking_id,
        old_status,
        new_status,
        change_note,
        changed_at
      FROM dbo.booking_status_history
      WHERE booking_id = @bookingId
      ORDER BY id ASC;
    `);

  const booking = result.recordsets[0][0];

  if (!booking) {
    return null;
  }

  return {
    bookingReference: booking.booking_reference,
    currentStatus: booking.status,
    history: result.recordsets[1],
  };
};

module.exports = {
  updateBookingStatus,
  getBookingStatusHistory,
};