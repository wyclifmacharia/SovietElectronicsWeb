const { sql, getPool } = require("../config/db");

// Retrieve active staff for appointment assignment.
const getActiveBookingStaff = async () => {
  const pool = getPool();

  const result = await pool.request().query(`
    SELECT
      id,
      full_name,
      phone,
      role_title,
      is_active
    FROM dbo.booking_staff
    WHERE is_active = 1
    ORDER BY full_name ASC, id ASC
  `);

  return result.recordset;
};
const scheduleBooking = async ({
  bookingId,
  staffId,
  scheduledDate,
  scheduledTime,
  scheduleNotes,
  changeNote,
}) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("bookingId", sql.BigInt, bookingId)
    .input("staffId", sql.BigInt, staffId)
    .input(
      "scheduledDateText",
      sql.NVarChar(10),
      scheduledDate
    )
    .input(
      "scheduledTimeText",
      sql.NVarChar(5),
      scheduledTime
    )
    .input(
      "scheduleNotes",
      sql.NVarChar(500),
      scheduleNotes
    )
    .input(
      "changeNote",
      sql.NVarChar(500),
      changeNote
    )
    .query(`
      SET NOCOUNT ON;
      SET XACT_ABORT ON;

      BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @appointmentDate DATE =
          CONVERT(DATE, @scheduledDateText, 23);

        DECLARE @appointmentTime TIME(0) =
          CONVERT(TIME(0), @scheduledTimeText);

        DECLARE @currentStatus NVARCHAR(20);
        DECLARE @oldDate DATE;
        DECLARE @oldTime TIME(0);
        DECLARE @oldStaffId BIGINT;
        DECLARE @oldNotes NVARCHAR(500);

        -- Lock the booking during scheduling.
        SELECT
          @currentStatus = status,
          @oldDate = scheduled_date,
          @oldTime = scheduled_time,
          @oldStaffId = assigned_staff_id,
          @oldNotes = schedule_notes
        FROM dbo.bookings WITH (UPDLOCK, HOLDLOCK)
        WHERE id = @bookingId;

        IF @currentStatus IS NULL
        BEGIN
          ROLLBACK TRANSACTION;
          SELECT 'NOT_FOUND' AS outcome;
          RETURN;
        END;

        -- Scheduling is only allowed for
        -- bookings that have been confirmed.
        IF @currentStatus <> 'CONFIRMED'
        BEGIN
          ROLLBACK TRANSACTION;

          SELECT
            'INVALID_STATUS' AS outcome,
            @currentStatus AS current_status;
          RETURN;
        END;

        -- Lock appointments for this staff member
        -- on the requested calendar date.
        DECLARE @lockResource NVARCHAR(255) =
          CONCAT(
            'booking-staff:',
            CONVERT(VARCHAR(20), @staffId),
            ':',
            CONVERT(CHAR(10), @appointmentDate, 23)
          );

        DECLARE @lockResult INT;

        EXEC @lockResult = sys.sp_getapplock
          @Resource = @lockResource,
          @LockMode = 'Exclusive',
          @LockOwner = 'Transaction',
          @LockTimeout = 5000;

        IF @lockResult < 0
        BEGIN
          ROLLBACK TRANSACTION;
          SELECT 'LOCK_BUSY' AS outcome;
          RETURN;
        END;

        -- Confirm that the staff member is active.
        IF NOT EXISTS (
          SELECT 1
          FROM dbo.booking_staff WITH (UPDLOCK, HOLDLOCK)
          WHERE id = @staffId
            AND is_active = 1
        )
        BEGIN
          ROLLBACK TRANSACTION;
          SELECT 'STAFF_UNAVAILABLE' AS outcome;
          RETURN;
        END;

        -- Kenya uses UTC+03:00 year-round.
        DECLARE @nowKenya DATETIME2(3) =
          DATEADD(HOUR, 3, SYSUTCDATETIME());

        IF (
          @appointmentDate < CONVERT(DATE, @nowKenya)
          OR (
            @appointmentDate = CONVERT(DATE, @nowKenya)
            AND @appointmentTime <=
                CONVERT(TIME(0), @nowKenya)
          )
        )
        BEGIN
          ROLLBACK TRANSACTION;
          SELECT 'PAST_APPOINTMENT' AS outcome;
          RETURN;
        END;

        -- Prevent assigning the same staff member
        -- to two jobs with an identical start time.
        DECLARE @conflictingBookingId BIGINT = NULL;

        SELECT TOP (1)
          @conflictingBookingId = id
        FROM dbo.bookings
        WHERE assigned_staff_id = @staffId
          AND scheduled_date = @appointmentDate
          AND scheduled_time = @appointmentTime
          AND status IN ('CONFIRMED', 'IN_PROGRESS')
          AND id <> @bookingId;

        IF @conflictingBookingId IS NOT NULL
        BEGIN
          ROLLBACK TRANSACTION;

          SELECT
            'SCHEDULE_CONFLICT' AS outcome;
          RETURN;
        END;

        DECLARE @outcome NVARCHAR(20) = 'UNCHANGED';

        -- Do not create duplicate history for an
        -- identical appointment and instructions.
        IF NOT (
          @oldDate = @appointmentDate
          AND @oldTime = @appointmentTime
          AND @oldStaffId = @staffId
          AND ISNULL(@oldNotes, '') =
              ISNULL(@scheduleNotes, '')
        )
        BEGIN
          UPDATE dbo.bookings
          SET
            scheduled_date = @appointmentDate,
            scheduled_time = @appointmentTime,
            assigned_staff_id = @staffId,
            schedule_notes = @scheduleNotes,
            schedule_updated_at = SYSUTCDATETIME(),
            updated_at = SYSUTCDATETIME()
          WHERE id = @bookingId;

          INSERT INTO dbo.booking_schedule_history (
            booking_id,
            old_scheduled_date,
            old_scheduled_time,
            old_assigned_staff_id,
            new_scheduled_date,
            new_scheduled_time,
            new_assigned_staff_id,
            change_note
          )
          VALUES (
            @bookingId,
            @oldDate,
            @oldTime,
            @oldStaffId,
            @appointmentDate,
            @appointmentTime,
            @staffId,
            @changeNote
          );

          SET @outcome = 'UPDATED';
        END;

        SELECT
          @outcome AS outcome,
          b.id,
          b.booking_reference,
          b.status,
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
          b.schedule_updated_at
        FROM dbo.bookings b
        LEFT JOIN dbo.booking_staff st
          ON b.assigned_staff_id = st.id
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
const getBookingScheduleHistory = async (bookingId) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("bookingId", sql.BigInt, bookingId)
    .query(`
      SELECT
        id,
        booking_reference,
        status,
        CONVERT(
          CHAR(10), scheduled_date, 23
        ) AS scheduled_date,
        CONVERT(
          CHAR(5), scheduled_time, 108
        ) AS scheduled_time
      FROM dbo.bookings
      WHERE id = @bookingId;

      SELECT
        h.id,
        h.booking_id,

        CONVERT(
          CHAR(10), h.old_scheduled_date, 23
        ) AS old_scheduled_date,

        CONVERT(
          CHAR(5), h.old_scheduled_time, 108
        ) AS old_scheduled_time,

        h.old_assigned_staff_id,
        previous_staff.full_name AS old_staff_name,

        CONVERT(
          CHAR(10), h.new_scheduled_date, 23
        ) AS new_scheduled_date,

        CONVERT(
          CHAR(5), h.new_scheduled_time, 108
        ) AS new_scheduled_time,

        h.new_assigned_staff_id,
        new_staff.full_name AS new_staff_name,

        h.change_note,
        h.changed_at

      FROM dbo.booking_schedule_history h

      LEFT JOIN dbo.booking_staff previous_staff
        ON h.old_assigned_staff_id =
           previous_staff.id

      LEFT JOIN dbo.booking_staff new_staff
        ON h.new_assigned_staff_id =
           new_staff.id

      WHERE h.booking_id = @bookingId
      ORDER BY h.id ASC;
    `);

  const booking = result.recordsets[0][0];

  if (!booking) {
    return null;
  }

  return {
    booking,
    history: result.recordsets[1],
  };
};

module.exports = {
  getActiveBookingStaff,
  scheduleBooking,
  getBookingScheduleHistory,
};