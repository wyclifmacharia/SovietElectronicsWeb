const crypto = require("crypto");

const { sql, getPool } = require("../config/db");

const {
  getBookingMailer,
} = require("../config/bookingMailer");

// Claim one pending notification addressed to
// the configured test inbox.
const claimOneTestNotification = async (testEmail) => {
  const pool = getPool();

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
    .query(`
      ;WITH next_notification AS (
        SELECT TOP (1)
          *
        FROM dbo.booking_notification_outbox
          WITH (
            UPDLOCK,
            READPAST,
            READCOMMITTEDLOCK
          )
        WHERE delivery_status = 'PENDING'
          AND channel = 'EMAIL'
          AND next_attempt_at <= SYSUTCDATETIME()
          AND LOWER(LTRIM(RTRIM(recipient_email)))
              = LOWER(@testEmail)
        ORDER BY next_attempt_at ASC, id ASC
      )
      UPDATE next_notification
      SET
        delivery_status = 'PROCESSING',
        claim_token = @claimToken,
        attempt_count = attempt_count + 1,
        last_attempt_at = SYSUTCDATETIME(),
        locked_until = DATEADD(
          MINUTE, 5, SYSUTCDATETIME()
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

// Mark successfully accepted email as sent.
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

// Record a failed SMTP attempt.
// Automatic retries will be added in Step 7D.
const markNotificationFailed = async (
  notificationId,
  claimToken,
  errorSummary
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
      "errorSummary",
      sql.NVarChar(1000),
      errorSummary
    )
    .query(`
      UPDATE dbo.booking_notification_outbox
      SET
        delivery_status = 'FAILED',
        last_error = @errorSummary,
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

// Process exactly one notification.
// This first implementation is test-only.
const processOneTestBookingEmail = async () => {
  if (
    process.env.BOOKING_NOTIFICATION_TEST_MODE !== "true"
  ) {
    throw new Error(
      "Manual test delivery is disabled"
    );
  }

  const testEmail = (
    process.env.BOOKING_NOTIFICATION_TEST_EMAIL || ""
  ).trim();

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)
  ) {
    throw new Error(
      "A valid BOOKING_NOTIFICATION_TEST_EMAIL is required"
    );
  }

  const mailer = getBookingMailer();

  const notification =
    await claimOneTestNotification(testEmail);

  if (!notification) {
    return {
      outcome: "EMPTY",
      message: "No pending test notifications found",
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
        address.toLowerCase() ===
        notification.recipient_email.toLowerCase()
    );

    if (!accepted) {
      const error = new Error(
        "SMTP recipient was not accepted"
      );

      error.code = "RECIPIENT_NOT_ACCEPTED";
      throw error;
    }

  } catch (error) {
    // Store a short diagnostic code rather than
    // logging sensitive customer message content.
    const errorSummary = [
      error.code || "SMTP_DELIVERY_ERROR",
      error.responseCode || "",
    ].filter(Boolean).join(": ");

    await markNotificationFailed(
      notification.id,
      notification.claim_token,
      errorSummary
    );

    return {
      outcome: "FAILED",
      notificationId: notification.id,
      errorCode: errorSummary,
    };
  }

  // SMTP accepted the message. Persist the result.
  const saved = await markNotificationSent(
    notification.id,
    notification.claim_token,
    info.messageId || null
  );

  if (!saved) {
    // Do not automatically resend an email after
    // an uncertain database acknowledgement.
    throw new Error(
      "Email accepted but SENT status could not be recorded. Manual reconciliation required."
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
};