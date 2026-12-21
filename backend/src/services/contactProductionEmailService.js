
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

// =============================================
// PRODUCTION CONFIGURATION AND SAFETY
// =============================================

function getContactBoundary() {
  const boundary =
    process.env.CONTACT_PRODUCTION_AFTER_ID;

  if (
    !boundary ||
    !/^\d+$/.test(boundary) ||
    !Number.isSafeInteger(Number(boundary))
  ) {
    throw new Error(
      "Invalid CONTACT_PRODUCTION_AFTER_ID"
    );
  }

  return Number(boundary);
}

function getProductionConfig() {
  if (
    process.env.CONTACT_PRODUCTION_ENABLED !== "true"
  ) {
    throw new Error(
      "Production contact notifications are disabled"
    );
  }

  if (
    process.env.CONTACT_NOTIFICATION_TEST_MODE === "true"
  ) {
    throw new Error(
      "Do not run production and test contact modes together"
    );
  }

  const recipient = (
    process.env.CONTACT_NOTIFICATION_EMAIL || ""
  ).trim();

  if (!isValidSingleRecipient(recipient)) {
    throw new Error(
      "A valid production contact recipient is required"
    );
  }

  return {
    boundary: getContactBoundary(),
    recipient,
    controlled: false,
    notificationId: null,
  };
}

function resolveContactExecutionContext(options) {
  if (options === undefined) {
    return getProductionConfig();
  }

  if (!options || options.controlled !== true) {
    throw new Error(
      "Invalid contact execution options"
    );
  }

  if (
    process.env.CONTACT_CONTROLLED_TEST_ENABLED !== "true"
  ) {
    throw new Error(
      "Controlled contact testing is disabled"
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

  const boundary = getContactBoundary();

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
      "Invalid or historical contact notification ID"
    );
  }

  const recipient = String(
    options.recipient || ""
  ).trim();

  const authorizedRecipient = String(
    process.env.CONTACT_NOTIFICATION_TEST_EMAIL || ""
  ).trim();

  const productionRecipient = String(
    process.env.CONTACT_NOTIFICATION_EMAIL || ""
  ).trim();

  if (
    !isValidSingleRecipient(recipient) ||
    !isValidSingleRecipient(authorizedRecipient) ||
    !isValidSingleRecipient(productionRecipient)
  ) {
    throw new Error(
      "Invalid controlled contact recipient configuration"
    );
  }

  if (recipient !== authorizedRecipient) {
    throw new Error(
      "Recipient is not authorized for controlled contact testing"
    );
  }

  return {
    boundary,
    controlled: true,
    notificationId,
    recipient,
  };
}

// =============================================
// RECOVER EXPIRED PROCESSING CLAIMS
// =============================================

async function recoverExpiredProductionContactClaims() {
  const { boundary } = getProductionConfig();

  const pool = getPool();

  const result = await pool.request()
    .input("boundary", sql.BigInt, boundary)
    .query(`
      UPDATE dbo.contact_notification_outbox
      SET
        delivery_status = 'FAILED',
        last_error = 'REVIEW:LEASE_EXPIRED_UNCERTAIN',
        claim_token = NULL,
        locked_until = NULL,
        updated_at = SYSUTCDATETIME()

      OUTPUT INSERTED.id

      WHERE id > @boundary
        AND channel = 'EMAIL'
        AND event_type = 'CONTACT_MESSAGE_RECEIVED'
        AND delivery_status = 'PROCESSING'
        AND locked_until IS NOT NULL
        AND locked_until < SYSUTCDATETIME();
    `);

  return result.recordset.length;
}

// =============================================
// CLAIM ONE ELIGIBLE CONTACT NOTIFICATION
// =============================================

async function claimOneProductionContactNotification(context) {
  const pool = getPool();
  const claimToken = crypto.randomUUID();

  const result = await pool.request()
    .input(
      "boundary",
      sql.BigInt,
      context.boundary
    )
    .input(
      "recipient",
      sql.NVarChar(254),
      context.recipient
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
    .query(`
      ;WITH next_notification AS (
        SELECT TOP (1) *
        FROM dbo.contact_notification_outbox
        WITH (
          UPDLOCK,
          READPAST,
          READCOMMITTEDLOCK
        )

        WHERE id > @boundary
          AND channel = 'EMAIL'
          AND event_type = 'CONTACT_MESSAGE_RECEIVED'
          AND attempt_count < @maxAttempts
          AND next_attempt_at <= SYSUTCDATETIME()

          AND (
            recipient_email IS NULL
            OR (
              recipient_email
                COLLATE Latin1_General_100_BIN2
                = @recipient
                COLLATE Latin1_General_100_BIN2
              AND DATALENGTH(recipient_email)
                = DATALENGTH(@recipient)
            )
          )

          AND (
            @controlled = 0
            OR (
              @controlled = 1
              AND id = @notificationId
              AND recipient_email IS NULL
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
        recipient_email = @recipient,
        claim_token = @claimToken,
        attempt_count = attempt_count + 1,
        last_attempt_at = SYSUTCDATETIME(),
        locked_until = DATEADD(
          MINUTE, 10, SYSUTCDATETIME()
        ),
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
}

// =============================================
// MARK CONTACT NOTIFICATION AS SENT
// =============================================

async function markContactNotificationSent(
  notification,
  messageId
) {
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
      UPDATE dbo.contact_notification_outbox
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

// =============================================
// RECORD FAILED DELIVERY
// =============================================

async function markContactNotificationFailed(
  notification,
  errorCode,
  retryable
) {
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
      UPDATE dbo.contact_notification_outbox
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
        INSERTED.last_error,
        INSERTED.next_attempt_at

      WHERE id = @id
        AND claim_token = @claimToken
        AND delivery_status = 'PROCESSING';
    `);

  return result.recordset[0] || null;
}

// =============================================
// PROCESS ONE PRODUCTION CONTACT EMAIL
// =============================================
async function processOneProductionContactEmail(options) {
  const context =
    resolveContactExecutionContext(options);

  const recipient = context.recipient;

  // Validate SMTP configuration before claiming.
  const mailer = getBookingMailer();

  const notification =
    await claimOneProductionContactNotification(context);

  if (!notification) {
    return {
      outcome: "EMPTY",
    };
  }
let info;

try {
  if (
    !isValidSingleRecipient(
      notification.recipient_email
    ) ||
    notification.recipient_email !== recipient
  ) {
    const error = new Error(
      "Claimed contact recipient mismatch"
    );

    error.code = "RECIPIENT_MISMATCH";

    throw error;
  }

  info = await mailer.sendMail({
      from: process.env.BOOKING_MAIL_FROM,
      to: {
        address: recipient,
        name: "Soviet Business Administrator",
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

    // Only DNS lookup failures are automatically retried.
   const retryable =
  !context.controlled && code === "EDNS";

    const errorCode = retryable
      ? "RETRYABLE:EDNS"
      : code === "EAUTH"
        ? "BLOCKED:EAUTH"
        : `REVIEW:${code.slice(0, 80)}`;

    const saved =
      await markContactNotificationFailed(
        notification,
        errorCode,
        retryable
      );

    if (!saved) {
      throw new Error(
        "Could not persist contact email failure"
      );
    }

    return {
      outcome: "FAILED",
      notificationId: notification.id,
      errorCode: saved.last_error,
      attemptCount: saved.attempt_count,
      retryScheduled:
        retryable &&
        saved.attempt_count < MAX_ATTEMPTS,
    };
  }

  // SMTP has accepted the email.
  // Never automatically resend if saving SENT fails.

  const saved = await markContactNotificationSent(
    notification,
    info.messageId || null
  );

  if (!saved) {
    throw new Error(
      "SMTP accepted contact email but SENT could not be recorded. Manual reconciliation required."
    );
  }

  return {
    outcome: "SENT",
    notificationId: notification.id,
    contactMessageId: notification.contact_message_id,
    eventType: notification.event_type,
    providerMessageId: info.messageId || null,
  };
}

module.exports = {
  getProductionConfig,
  processOneProductionContactEmail,
  recoverExpiredProductionContactClaims,
};
