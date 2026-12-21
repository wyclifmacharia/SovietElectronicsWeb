const crypto = require("crypto");

const { sql, getPool } = require("../config/db");
const {
  getBookingMailer,
} = require("../config/bookingMailer");

const MAX_ATTEMPTS = 5;

// ==========================================
// VALIDATE CONTACT EMAIL TEST CONFIGURATION
// ==========================================

const getContactTestEmail = () => {
    if (
    process.env.CONTACT_PRODUCTION_ENABLED === "true"
  ) {
    throw new Error(
      "Contact test processing is prohibited in production mode"
    );
  }

  if (
    process.env.CONTACT_NOTIFICATION_TEST_MODE !== "true"
  ) {
    throw new Error(
      "Contact notification test mode is disabled"
    );
  }

  const email = (
    process.env.CONTACT_NOTIFICATION_TEST_EMAIL || ""
  ).trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(
      "Invalid contact notification test email"
    );
  }

  return email;
};

// ==========================================
// RECOVER ABANDONED PROCESSING CLAIMS
// ==========================================

// An interrupted SMTP send may already have
// been accepted by Gmail. Do not resend it
// automatically.

const recoverExpiredContactClaims = async () => {
  const pool = getPool();
  const recipient = getContactTestEmail();

  const result = await pool
    .request()
    .input(
      "recipient",
      sql.NVarChar(254),
      recipient
    )
    .query(`
      UPDATE dbo.contact_notification_outbox
      SET
        delivery_status = 'FAILED',
        last_error =
          'REVIEW:LEASE_EXPIRED_UNCERTAIN',
        claim_token = NULL,
        locked_until = NULL,
        updated_at = SYSUTCDATETIME()

      OUTPUT INSERTED.id

      WHERE delivery_status = 'PROCESSING'
        AND locked_until IS NOT NULL
        AND locked_until < SYSUTCDATETIME()
        AND LOWER(LTRIM(RTRIM(recipient_email))) =
            @recipient;
    `);

  return result.recordset.length;
};

// ==========================================
// CLAIM ONE PENDING CONTACT NOTIFICATION
// ==========================================

const claimOneContactNotification = async () => {
  const pool = getPool();
  const recipient = getContactTestEmail();

  const claimToken = crypto.randomUUID();

  const result = await pool
    .request()
    .input(
      "recipient",
      sql.NVarChar(254),
      recipient
    )
    .input(
      "claimToken",
      sql.UniqueIdentifier,
      claimToken
    )
    .input("maxAttempts", sql.Int, MAX_ATTEMPTS)
    .query(`
      ;WITH next_notification AS
      (
        SELECT TOP (1) *
        FROM dbo.contact_notification_outbox
          WITH (
            UPDLOCK,
            READPAST,
            READCOMMITTEDLOCK
          )

        WHERE channel = 'EMAIL'
          AND event_type =
              'CONTACT_MESSAGE_RECEIVED'

          AND attempt_count < @maxAttempts

          AND next_attempt_at <=
              SYSUTCDATETIME()

          AND (
            recipient_email IS NULL
            OR LOWER(LTRIM(RTRIM(recipient_email))) =
                @recipient
          )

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
        recipient_email = @recipient,
        claim_token = @claimToken,
        attempt_count = attempt_count + 1,
        last_attempt_at = SYSUTCDATETIME(),
        locked_until =
            DATEADD(MINUTE, 10, SYSUTCDATETIME()),
        updated_at = SYSUTCDATETIME()

      OUTPUT
        INSERTED.id,
        INSERTED.contact_message_id,
        INSERTED.event_type,
        INSERTED.recipient_email,
        INSERTED.email_subject,
        INSERTED.email_body,
        INSERTED.attempt_count,
        INSERTED.claim_token;
    `);

  return result.recordset[0] || null;
};

// ==========================================
// MARK CONTACT NOTIFICATION AS SENT
// ==========================================

const markContactNotificationSent = async (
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
      UPDATE dbo.contact_notification_outbox
      SET
        delivery_status = 'SENT',
        sent_at = SYSUTCDATETIME(),
        provider_message_id = @providerMessageId,
        last_error = NULL,
        claim_token = NULL,
        locked_until = NULL,
        updated_at = SYSUTCDATETIME()

      OUTPUT INSERTED.id

      WHERE id = @id
        AND claim_token = @claimToken
        AND delivery_status = 'PROCESSING';
    `);

  return result.recordset.length === 1;
};

// ==========================================
// RECORD CONTACT EMAIL DELIVERY FAILURE
// ==========================================

const markContactNotificationFailed = async (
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
      UPDATE dbo.contact_notification_outbox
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

        claim_token = NULL,
        locked_until = NULL,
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

// ==========================================
// PROCESS ONE CONTACT NOTIFICATION
// ==========================================

const processOneContactEmail = async () => {
  const testEmail = getContactTestEmail();

  // Verify the SMTP configuration before
  // claiming a notification.
  const mailer = getBookingMailer();

  const notification =
    await claimOneContactNotification();

  if (!notification) {
    return {
      outcome: "EMPTY",
    };
  }

  let info;

  try {
    info = await mailer.sendMail({
      from: process.env.BOOKING_MAIL_FROM,
      to: testEmail,
      subject: notification.email_subject,
      text: notification.email_body,
    });

    const accepted = (info.accepted || []).some(
      (address) =>
        String(address).trim().toLowerCase() ===
        testEmail
    );

    if (!accepted) {
      const error = new Error(
        "Gmail did not accept the test recipient"
      );

      error.code = "RECIPIENT_NOT_ACCEPTED";

      throw error;
    }

  } catch (error) {
    const code = String(
      error.code || "UNKNOWN"
    ).toUpperCase();

    // DNS lookup failures can be retried.
    // Uncertain SMTP outcomes require review.
    const safeToRetry = code === "EDNS";

    const retryScheduled =
      safeToRetry &&
      notification.attempt_count < MAX_ATTEMPTS;

    const errorCode = retryScheduled
      ? "RETRYABLE:EDNS"
      : safeToRetry
        ? "EXHAUSTED:EDNS"
        : `REVIEW:${code.slice(0, 80)}`;

    const failure = await markContactNotificationFailed(
      notification.id,
      notification.claim_token,
      errorCode,
      retryScheduled
    );

    if (!failure) {
      throw new Error(
        "Failed to persist contact email error"
      );
    }

    return {
      outcome: "FAILED",
      notificationId: notification.id,
      errorCode,
      attemptCount: failure.attempt_count,
      retryScheduled,
      nextAttemptAt: retryScheduled
        ? failure.next_attempt_at
        : null,
    };
  }

  // Gmail has accepted the message.
  // Never automatically resend if saving
  // the SENT status now fails.
  const saved = await markContactNotificationSent(
    notification.id,
    notification.claim_token,
    info.messageId || null
  );

  if (!saved) {
    throw new Error(
      "SMTP accepted email but SENT status was not recorded. Manual reconciliation required."
    );
  }

  return {
    outcome: "SENT",
    notificationId: notification.id,
    contactMessageId: notification.contact_message_id,
    eventType: notification.event_type,
    attemptCount: notification.attempt_count,
    providerMessageId: info.messageId || null,
  };
};

module.exports = {
  getContactTestEmail,
  recoverExpiredContactClaims,
  processOneContactEmail,
};