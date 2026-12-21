
const crypto = require("crypto");

const { sql, getPool } = require("../config/db");
const { getBookingMailer } = require("../config/bookingMailer");

const MAX_ATTEMPTS = 5;
function isValidSingleRecipient(value) {
  if (typeof value !== "string") {
    return false;
  }

  if (value.length === 0 || value.length > 254) {
    return false;
  }

  const pattern =
    /^[A-Za-z0-9.!#$%&'*+/=?^_~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

  if (!pattern.test(value)) {
    return false;
  }

  const parts = value.split("@");
  const localPart = parts[0];
  const domain = parts[1];

  if (
    localPart.length > 64 ||
    localPart.startsWith(".") ||
    localPart.endsWith(".") ||
    localPart.includes("..")
  ) {
    return false;
  }

  return domain.split(".").every(
    (label) =>
      label.length <= 63 &&
      !label.startsWith("-") &&
      !label.endsWith("-")
  );
}

function resolveExecutionContext(options) {
  if (options === undefined) {
    return {
      boundary: assertProductionEnabled(),
      controlled: false,
      notificationId: null,
      recipient: null,
    };
  }

  if (!options || options.controlled !== true) {
    throw new Error(
      "Invalid booking execution options"
    );
  }

  if (
    process.env.BOOKING_CONTROLLED_TEST_ENABLED !== "true"
  ) {
    throw new Error(
      "Controlled booking testing is disabled"
    );
  }

  if (
    process.env.BOOKING_PRODUCTION_ENABLED !== "false" ||
    process.env.CONTACT_PRODUCTION_ENABLED !== "false" ||
    process.env.BOOKING_NOTIFICATION_TEST_MODE !== "false" ||
    process.env.CONTACT_NOTIFICATION_TEST_MODE !== "false"
  ) {
    throw new Error(
      "All notification modes must be disabled during controlled testing"
    );
  }

  const boundary = getProductionBoundary();

  const rawId = String(
    options.notificationId ?? ""
  );

  const notificationId = Number(rawId);

  if (
    !/^\d+$/.test(rawId) ||
    !Number.isSafeInteger(notificationId) ||
    notificationId <= boundary
  ) {
    throw new Error(
      "Invalid or historical test notification ID"
    );
  }

  const recipient = String(
    options.recipient || ""
  ).trim();

  const authorizedRecipient = String(
    process.env.BOOKING_NOTIFICATION_TEST_EMAIL || ""
  ).trim();

  if (
    !isValidSingleRecipient(recipient) ||
    !isValidSingleRecipient(authorizedRecipient)
  ) {
    throw new Error(
      "Invalid controlled test recipient"
    );
  }

  if (recipient !== authorizedRecipient) {
    throw new Error(
      "Recipient is not authorized for controlled testing"
    );
  }

  return {
    boundary,
    controlled: true,
    notificationId,
    recipient,
  };
}

function getProductionBoundary() {
  const value = process.env.BOOKING_PRODUCTION_AFTER_ID;

  if (
    !value ||
    !/^\d+$/.test(value) ||
    !Number.isSafeInteger(Number(value))
  ) {
    throw new Error(
      "Invalid BOOKING_PRODUCTION_AFTER_ID"
    );
  }

  return Number(value);
}

function assertProductionEnabled() {
  if (process.env.BOOKING_PRODUCTION_ENABLED !== "true") {
    throw new Error(
      "Production booking notifications are disabled"
    );
  }

  if (
    process.env.BOOKING_NOTIFICATION_TEST_MODE === "true"
  ) {
    throw new Error(
      "Do not run production and test booking modes together"
    );
  }

  return getProductionBoundary();
}

async function recoverExpiredProductionClaims() {
  const boundary = assertProductionEnabled();
  const pool = getPool();

  const result = await pool.request()
    .input("boundary", sql.BigInt, boundary)
    .query(`
      UPDATE dbo.booking_notification_outbox
      SET
        delivery_status = 'FAILED',
        last_error = 'REVIEW:LEASE_EXPIRED_UNCERTAIN',
        locked_until = NULL,
        claim_token = NULL,
        updated_at = SYSUTCDATETIME()
      OUTPUT INSERTED.id
      WHERE id > @boundary
        AND delivery_status = 'PROCESSING'
        AND locked_until IS NOT NULL
        AND locked_until < SYSUTCDATETIME();
    `);

  return result.recordset.length;
}

async function claimOneProductionNotification(context) {
  const pool = getPool();
  const claimToken = crypto.randomUUID();

  const result = await pool.request()
    .input(
      "boundary",
      sql.BigInt,
      context.boundary
    )
    .input(
      "claimToken",
      sql.UniqueIdentifier,
      claimToken
    )
    .input(
      "maxAttempts",
      sql.Int,
      MAX_ATTEMPTS
    )
    .input(
      "controlled",
      sql.Bit,
      context.controlled
    )
    .input(
      "notificationId",
      sql.BigInt,
      context.notificationId
    )
    .input(
      "authorizedRecipient",
      sql.NVarChar(254),
      context.recipient
    )
    .query(`
      ;WITH next_notification AS (
        SELECT TOP (1) *
        FROM dbo.booking_notification_outbox
        WITH (
          UPDLOCK,
          READPAST,
          READCOMMITTEDLOCK
        )
        WHERE id > @boundary
          AND channel = 'EMAIL'
          AND recipient_email IS NOT NULL
          AND LTRIM(RTRIM(recipient_email)) <> ''
          AND attempt_count < @maxAttempts
          AND next_attempt_at <= SYSUTCDATETIME()

          AND (
            @controlled = 0
            OR (
              @controlled = 1
              AND id = @notificationId
              AND recipient_email
                  COLLATE Latin1_General_100_BIN2
                  = @authorizedRecipient
                  COLLATE Latin1_General_100_BIN2
              AND DATALENGTH(recipient_email)
                  = DATALENGTH(@authorizedRecipient)
              AND delivery_status = 'PENDING'
              AND attempt_count = 0
              AND claim_token IS NULL
              AND locked_until IS NULL
            )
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
}

async function markSent(notification, messageId) {
  const pool = getPool();

  const result = await pool.request()
    .input("id", sql.BigInt, notification.id)
    .input(
      "claimToken",
      sql.UniqueIdentifier,
      notification.claim_token
    )
    .input(
      "messageId",
      sql.NVarChar(255),
      messageId
        ? String(messageId).slice(0, 255)
        : null
    )
    .query(`
      UPDATE dbo.booking_notification_outbox
      SET
        delivery_status = 'SENT',
        sent_at = SYSUTCDATETIME(),
        provider_message_id = @messageId,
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
}

async function markFailed(notification, errorCode, retryable) {
  const pool = getPool();

  const result = await pool.request()
    .input("id", sql.BigInt, notification.id)
    .input(
      "claimToken",
      sql.UniqueIdentifier,
      notification.claim_token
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
        last_error =
          CASE
            WHEN @retryable = 1
             AND attempt_count >= @maxAttempts
            THEN 'EXHAUSTED:EDNS'
            ELSE @errorCode
          END,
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
        INSERTED.last_error

      WHERE id = @id
        AND claim_token = @claimToken
        AND delivery_status = 'PROCESSING';
    `);

  return result.recordset[0] || null;
}

async function processOneProductionBookingEmail(options) {
  const context = resolveExecutionContext(options);

  // Validate SMTP configuration before claiming.
  const mailer = getBookingMailer();

  const notification =
    await claimOneProductionNotification(context);

  if (!notification) {
    return { outcome: "EMPTY" };
  }

  const recipient = String(
    notification.recipient_email || ""
  ).trim();

  let info;

  try {
  if (!isValidSingleRecipient(recipient)) {
      const invalid = new Error(
        "Invalid recipient email address"
      );
      invalid.code = "INVALID_RECIPIENT";
      throw invalid;
    }

  if (
  context.controlled &&
  recipient !== context.recipient
) {
  const mismatch = new Error(
    "Controlled test recipient mismatch"
  );

  mismatch.code = "RECIPIENT_MISMATCH";
  throw mismatch;
}

info = await mailer.sendMail({
  from: process.env.BOOKING_MAIL_FROM,
  to: {
    address: recipient,
    name: "",
  },
  subject: notification.email_subject,
  text: notification.email_body,
});

    const accepted = (info.accepted || []).some(
      (address) =>
        String(address).trim().toLowerCase() ===
        recipient.toLowerCase()
    );

    if (!accepted) {
      const rejected = new Error(
        "SMTP recipient was not accepted"
      );
      rejected.code = "RECIPIENT_NOT_ACCEPTED";
      throw rejected;
    }
  } catch (error) {
    const code = String(
      error.code || "UNKNOWN"
    ).toUpperCase();

    // Only a DNS lookup failure is automatically retried.
    // Other outcomes may have uncertain delivery status.
   const retryable =
  !context.controlled && code === "EDNS";

    const saved = await markFailed(
      notification,
      retryable
        ? "RETRYABLE:EDNS"
        : `REVIEW:${code.slice(0, 80)}`,
      retryable
    );

    if (!saved) {
      throw new Error(
        "Could not persist booking email failure"
      );
    }

    return {
      outcome: "FAILED",
      notificationId: notification.id,
      errorCode: saved.last_error,
      retryScheduled:
        retryable &&
        saved.attempt_count < MAX_ATTEMPTS,
    };
  }

  // SMTP accepted the message.
  // Never automatically resend if recording SENT fails.
  const saved = await markSent(
    notification,
    info.messageId || null
  );

  if (!saved) {
    throw new Error(
      "SMTP accepted the email but SENT could not be recorded. Manual reconciliation required."
    );
  }

  return {
    outcome: "SENT",
    notificationId: notification.id,
    eventType: notification.event_type,
    providerMessageId: info.messageId || null,
  };
}

module.exports = {
  processOneProductionBookingEmail,
  recoverExpiredProductionClaims,
};
