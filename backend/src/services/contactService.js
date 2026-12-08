const crypto = require("crypto");
const { sql, getPool } = require("../config/db");

// ============================================
// GENERATE UNIQUE CONTACT REFERENCE
// ============================================

const generateMessageReference = () => {
  return (
    "CM-" +
    crypto.randomBytes(12)
      .toString("hex")
      .toUpperCase()
  );
};

// ============================================
// GENERATE REQUEST FINGERPRINT
// ============================================

const generateRequestFingerprint = (data) => {
  const normalizedData = {
    fullName: data.fullName,
    email: data.email,
    phone: data.phone || null,
    subject: data.subject,
    message: data.message,
  };

  return crypto
    .createHash("sha256")
    .update(JSON.stringify(normalizedData))
    .digest("hex");
};

// ============================================
// FIND MESSAGE BY IDEMPOTENCY KEY
// ============================================

const findExistingMessage = async (
  pool,
  idempotencyKey
) => {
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
        message_reference AS messageReference,
        request_fingerprint AS requestFingerprint,
        status,
        created_at AS createdAt
      FROM dbo.contact_messages
      WHERE idempotency_key = @idempotencyKey;
    `);

  return result.recordset[0] || null;
};

// ============================================
// HANDLE EXISTING MESSAGE
// ============================================

const handleExistingMessage = (
  existing,
  fingerprint
) => {
  if (
    String(existing.requestFingerprint).trim() !==
    fingerprint
  ) {
    return {
      conflict: true,
      replayed: false,
      message: null,
    };
  }

  return {
    conflict: false,
    replayed: true,
    message: existing,
  };
};

// ============================================
// CREATE CONTACT MESSAGE
// ============================================

const createContactMessage = async (
  data,
  idempotencyKey
) => {
  const pool = getPool();

  const fingerprint =
    generateRequestFingerprint(data);

  // STEP 1: Check for existing request.
  const existing = await findExistingMessage(
    pool,
    idempotencyKey
  );

  if (existing) {
    return handleExistingMessage(
      existing,
      fingerprint
    );
  }

  // STEP 2: Generate reference.
  const messageReference =
    generateMessageReference();

  try {
    const result = await pool
      .request()

      .input(
        "messageReference",
        sql.NVarChar(40),
        messageReference
      )

      .input(
        "fullName",
        sql.NVarChar(160),
        data.fullName
      )

      .input(
        "email",
        sql.NVarChar(254),
        data.email
      )

      .input(
        "phone",
        sql.NVarChar(40),
        data.phone || null
      )

      .input(
        "subject",
        sql.NVarChar(200),
        data.subject
      )

      .input(
        "messageBody",
        sql.NVarChar(4000),
        data.message
      )

      .input(
        "idempotencyKey",
        sql.UniqueIdentifier,
        idempotencyKey
      )

      .input(
        "fingerprint",
        sql.Char(64),
        fingerprint
      )

      .query(`
        DECLARE @createdMessages TABLE
        (
          id BIGINT,
          message_reference NVARCHAR(40),
          status NVARCHAR(20),
          created_at DATETIME2(3)
        );

        INSERT INTO dbo.contact_messages
        (
          message_reference,
          full_name,
          email,
          phone,
          subject,
          message_body,
          idempotency_key,
          request_fingerprint
        )

        OUTPUT
          INSERTED.id,
          INSERTED.message_reference,
          INSERTED.status,
          INSERTED.created_at

        INTO @createdMessages
        (
          id,
          message_reference,
          status,
          created_at
        )

        VALUES
        (
          @messageReference,
          @fullName,
          @email,
          @phone,
          @subject,
          @messageBody,
          @idempotencyKey,
          @fingerprint
        );

        SELECT
          id,
          message_reference AS messageReference,
          status,
          created_at AS createdAt
        FROM @createdMessages;
      `);

    const savedMessage = result.recordset[0];

    if (!savedMessage) {
      throw new Error(
        "Contact message insertion returned no record"
      );
    }

    return {
      conflict: false,
      replayed: false,
      message: savedMessage,
    };

  } catch (error) {
    // Handle concurrent submissions with same UUID.
    const errorNumber =
      error.number ??
      error.originalError?.info?.number;

    if (
      errorNumber === 2601 ||
      errorNumber === 2627
    ) {
      const concurrentMessage =
        await findExistingMessage(
          pool,
          idempotencyKey
        );

      if (concurrentMessage) {
        return handleExistingMessage(
          concurrentMessage,
          fingerprint
        );
      }
    }

    throw error;
  }
};

module.exports = {
  createContactMessage,
};