const crypto = require("crypto");

const { sql, getPool } = require("../config/db");

const {
  getBookingMailer,
} = require("../config/bookingMailer");

const MAX_ATTEMPTS = 5;

// =============================================
// TEST MODE SAFETY
// =============================================

const getTestEmail = () => {
    if (
    process.env.BOOKING_PRODUCTION_ENABLED === "true"
  ) {
    throw new Error(
      "Booking test processing is prohibited in production mode"
    );
  }
  if (
    process.env.BOOKING_NOTIFICATION_TEST_MODE !== "true"
  ) {
    throw new Error(
      "Automatic test email processing is disabled"
    );
  }

  const email = (
    process.env.BOOKING_NOTIFICATION_TEST_EMAIL || ""
  ).trim().toLowerCase();

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error(
      "A valid test recipient is required"
    );
  }

  return email;
};

// =============================================
// RECOVER EXPIRED PROCESSING CLAIMS
// =============================================

// We cannot know whether an interrupted SMTP
// operation already delivered a message.
//
// Therefore, expired claims are flagged for
// manual review, not automatically resent.

const recoverExpiredTestClaims = async () => {
  const pool = getPool();
  const testEmail = getTestEmail();

  const result = await pool
    .request()
    .input("testEmail", sql.NVarChar(254), testEmail)
    .query(`
      UPDATE dbo.booking_notification_outbox
      SET
        delivery_status = 'FAILED',
        last_error =
          'REVIEW:LEASE_EXPIRED_UNCERTAIN',
        locked_until = NULL,
        claim_token = NULL,
        updated_at = SYSUTCDATETIME()

      OUTPUT INSERTED.id

      WHERE delivery_status = 'PROCESSING'
        AND locked_until IS NOT NULL
        AND locked_until < SYSUTCDATETIME()
        AND LOWER(LTRIM(RTRIM(recipient_email))) =
            @testEmail;
    `);

  return result.recordset.length;
};

// =============================================
// CLAIM ONE ELIGIBLE NOTIFICATION
// =============================================

const claimOneTestNotification = async () => {
  const pool = getPool();
  const testEmail = getTestEmail();

  const claimToken = crypto.randomUUID();

  const result = await pool
    .request()
    .input(
      "claimToken",
      sql.UniqueIdentifier,
      claimToken
    )
    .input(
      "testEmail",
      sql.NVarChar(254),
      testEmail
    )
    .input("maxAttempts", sql.Int, MAX_ATTEMPTS)
    .query(`
      ;WITH next_notification AS (
        SELECT TOP (1) *
        FROM dbo.booking_notification_outbox
          WITH (
            UPDLOCK,
            READPAST,
            READCOMMITTEDLOCK
          )
        WHERE channel = 'EMAIL'
          AND LOWER(LTRIM(RTRIM(recipient_email))) =
              @testEmail
          AND attempt_count < @maxAttempts
          AND next_attempt_at <= SYSUTCDATETIME()
          AND (
            delivery_status = 'PENDING'
            OR (
              delivery_status = 'FAILED'
              AND last_error = 'RETRYABLE:EDNS'
            )
          )
        ORDER BY next_attempt_at ASC, id ASC
      )

      UPDATE next_notification
      SET
        delivery_status = 'PROCESSING',
        claim_token = @claimToken,
        attempt_count = attempt_count + 1,
        last_attempt_at = SYSUTCDATETIME(),
        locked_until = DATEADD(
          MINUTE, 10, SYSUTCDATETIME()
        ),
        updated_at = SYSUTCDATETIME()

      OUTPUT
        INSERTED.id,
        INSERTED.event_type,
        INSERTED.recipient_email,
        INSERTED.email_subject,
        INSERTED.email_body,
        INSERTED.claim_token,
        INSERTED.attempt_count;
    `);

  return result.recordset[0] || null;
};

// =============================================
// MARK NOTIFICATION AS SENT
// =============================================

const markNotificationSent = async (
  notificationId,
  claimToken,
  providerMessageId
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("id", sql.BigInt, notificationId)
    .input(
      "claimToken",
      sql.UniqueIdentifier,
      claimToken
    )
    .input(
      "providerMessageId",
      sql.NVarChar(255),
      providerMessageId
        ? String(providerMessageId).slice(0, 255)
        : null
    )
    .query(`
      UPDATE dbo.booking_notification_outbox
      SET
        delivery_status = 'SENT',
        sent_at = SYSUTCDATETIME(),
        provider_message_id = @providerMessageId,
        last_error = NULL,
        locked_until = NULL,
        claim_token = NULL,
        updated_at = SYSUTCDATETIME()

      OUTPUT INSERTED.id

      WHERE id = @id
        AND claim_token = @claimToken
        AND delivery_status = 'PROCESSING';
    `);

  return result.recordset.length === 1;
};

// =============================================
// RECORD DELIVERY FAILURE
// =============================================

const markNotificationFailed = async (
  notificationId,
  claimToken,
  errorCode,
  retryable
) => {
  const pool = getPool();

  const result = await pool
    .request()
    .input("id", sql.BigInt, notificationId)
    .input(
      "claimToken",
      sql.UniqueIdentifier,
      claimToken
    )
    .input(
      "errorCode",
      sql.NVarChar(1000),
      errorCode
    )
    .input("retryable", sql.Bit, retryable)
    .input("maxAttempts", sql.Int, MAX_ATTEMPTS)
    .query(`
      UPDATE dbo.booking_notification_outbox
      SET
        delivery_status = 'FAILED',
        last_error = @errorCode,

        next_attempt_at =
          CASE
            WHEN @retryable = 1
             AND attempt_count < @maxAttempts
            THEN DATEADD(
              SECOND,
              CASE attempt_count
                WHEN 1 THEN 60
                WHEN 2 THEN 120
                WHEN 3 THEN 240
                WHEN 4 THEN 480
                ELSE 960
              END,
              SYSUTCDATETIME()
            )
            ELSE next_attempt_at
          END,

        locked_until = NULL,
        claim_token = NULL,
        updated_at = SYSUTCDATETIME()

      OUTPUT
        INSERTED.id,
        INSERTED.attempt_count,
        INSERTED.next_attempt_at

      WHERE id = @id
        AND claim_token = @claimToken
        AND delivery_status = 'PROCESSING';
    `);

  return result.recordset[0] || null;
};
// =============================================
// PROCESS ONE EMAIL
// =============================================

const processOneTestBookingEmail = async () => {
  // Validate test mode before accessing the queue.
  getTestEmail();

  const mailer = getBookingMailer();

  const notification =
    await claimOneTestNotification();

  if (!notification) {
    return {
      outcome: "EMPTY",
      message: "No eligible test notifications found",
    };
  }

  let info;

  try {
    info = await mailer.sendMail({
      from: process.env.BOOKING_MAIL_FROM,
      to: notification.recipient_email,
      subject: notification.email_subject,
      text: notification.email_body,
    });

    const accepted = (info.accepted || []).some(
      (address) =>
        String(address).trim().toLowerCase() ===
        notification.recipient_email.trim().toLowerCase()
    );

    if (!accepted) {
      const error = new Error(
        "SMTP recipient was not accepted"
      );

      error.code = "RECIPIENT_NOT_ACCEPTED";
      throw error;
    }

  } catch (error) {
    const code = String(
      error.code || "UNKNOWN"
    ).toUpperCase();

    // Retry only a DNS lookup failure.
    // Other SMTP errors may have an uncertain
    // delivery result and need manual review.
    const retryable = code === "EDNS";

    const errorCode = retryable
      ? "RETRYABLE:EDNS"
      : code === "EAUTH"
        ? "BLOCKED:EAUTH"
        : `REVIEW:${code.slice(0, 80)}`;

    const failure = await markNotificationFailed(
      notification.id,
      notification.claim_token,
      errorCode,
      retryable
    );

    if (!failure) {
      throw new Error(
        "Could not record failed email attempt"
      );
    }

    return {
      outcome: "FAILED",
      notificationId: notification.id,
      attemptCount: failure.attempt_count,
      errorCode,
      retryScheduled:
        retryable &&
        failure.attempt_count < MAX_ATTEMPTS,
      nextAttemptAt:
        retryable &&
        failure.attempt_count < MAX_ATTEMPTS
          ? failure.next_attempt_at
          : null,
    };
  }

  // The SMTP provider has accepted the email.
  // A failure from this point onward must NOT
  // cause automatic resending.
  const saved = await markNotificationSent(
    notification.id,
    notification.claim_token,
    info.messageId || null
  );

  if (!saved) {
    throw new Error(
      "SMTP accepted email, but SENT status was not saved. Manual reconciliation required."
    );
  }

  return {
    outcome: "SENT",
    notificationId: notification.id,
    eventType: notification.event_type,
    attemptCount: notification.attempt_count,
    providerMessageId: info.messageId || null,
  };
};

module.exports = {
  processOneTestBookingEmail,
  recoverExpiredTestClaims,
};