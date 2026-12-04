
const sql = require("mssql");
const { getPool } = require("../config/db");

/**
 * Save an incoming Safaricom STK callback.
 *
 * Callback data is untrusted until verified.
 * This function DOES NOT update payment status.
 */
const saveCallbackEvent = async ({
  orderIdFromUrl,
  payload
}) => {
  // 1. Validate order reference
  if (
    typeof orderIdFromUrl !== "string" ||
    !/^[A-Za-z0-9_-]{1,64}$/.test(orderIdFromUrl)
  ) {
    throw new Error("Invalid callback order reference");
  }

  // 2. Extract Safaricom callback
  const callback = payload?.Body?.stkCallback;

  if (!callback || typeof callback !== "object") {
    throw new Error("Invalid Safaricom callback payload");
  }

  const {
    CheckoutRequestID,
    MerchantRequestID,
    ResultCode,
    ResultDesc,
    CallbackMetadata
  } = callback;

  // 3. Validate Safaricom identifiers
  if (
    typeof CheckoutRequestID !== "string" ||
    !CheckoutRequestID.trim() ||
    CheckoutRequestID.length > 100 ||
    typeof MerchantRequestID !== "string" ||
    !MerchantRequestID.trim() ||
    MerchantRequestID.length > 100 ||
    ResultCode === null ||
    ResultCode === undefined ||
    !Number.isInteger(Number(ResultCode))
  ) {
    throw new Error("Invalid Safaricom callback identifiers");
  }

  // 4. Extract optional callback metadata
  const items = Array.isArray(CallbackMetadata?.Item)
    ? CallbackMetadata.Item
    : [];

  const getMetadata = (name) =>
    items.find((item) => item?.Name === name)?.Value ?? null;

  const rawAmount = getMetadata("Amount");
  const numericAmount = Number(rawAmount);

  const reportedAmount =
    rawAmount !== null &&
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    numericAmount < 1000000000000
      ? numericAmount
      : null;

  const rawPhone = getMetadata("PhoneNumber");
  const reportedPhoneNumber =
    rawPhone == null
      ? null
      : String(rawPhone).slice(0, 20);

  const rawReceipt = getMetadata("MpesaReceiptNumber");
  const reportedReceiptNumber =
    rawReceipt == null
      ? null
      : String(rawReceipt).slice(0, 100);

  const rawTransactionDate = getMetadata("TransactionDate");
  const transactionDate =
    rawTransactionDate == null
      ? null
      : String(rawTransactionDate);

  const reportedTransactionDate =
    transactionDate && /^\d{14}$/.test(transactionDate)
      ? transactionDate
      : null;

  // 5. Preserve the original callback
  const rawPayload = JSON.stringify(payload);

  // 6. Connect to SQL Server
  const pool = getPool();

  // 7. Insert callback into inbox
  const result = await pool
    .request()
    .input(
      "OrderIDFromUrl",
      sql.NVarChar(64),
      orderIdFromUrl
    )
    .input(
      "CheckoutRequestID",
      sql.NVarChar(100),
      CheckoutRequestID.trim()
    )
    .input(
      "MerchantRequestID",
      sql.NVarChar(100),
      MerchantRequestID.trim()
    )
    .input("ResultCode", sql.Int, Number(ResultCode))
    .input(
      "ResultDesc",
      sql.NVarChar(1024),
      ResultDesc == null
        ? null
        : String(ResultDesc).slice(0, 1024)
    )
    .input(
      "ReportedAmount",
      sql.Decimal(18, 2),
      reportedAmount
    )
    .input(
      "ReportedPhoneNumber",
      sql.NVarChar(20),
      reportedPhoneNumber
    )
    .input(
      "ReportedReceiptNumber",
      sql.NVarChar(100),
      reportedReceiptNumber
    )
    .input(
      "ReportedTransactionDate",
      sql.NVarChar(14),
      reportedTransactionDate
    )
    .input(
      "RawPayload",
      sql.NVarChar(sql.MAX),
      rawPayload
    )
    .query(`
      INSERT INTO dbo.MpesaCallbackInbox
      (
        OrderIDFromUrl,
        CheckoutRequestID,
        MerchantRequestID,
        ResultCode,
        ResultDesc,
        ReportedAmount,
        ReportedPhoneNumber,
        ReportedReceiptNumber,
        ReportedTransactionDate,
        RawPayload,
        ProcessingStatus
      )
      OUTPUT
        INSERTED.CallbackID,
        INSERTED.OrderIDFromUrl,
        INSERTED.CheckoutRequestID,
        INSERTED.MerchantRequestID,
        INSERTED.ResultCode,
        INSERTED.ProcessingStatus,
        INSERTED.ReceivedAt
      VALUES
      (
        @OrderIDFromUrl,
        @CheckoutRequestID,
        @MerchantRequestID,
        @ResultCode,
        @ResultDesc,
        @ReportedAmount,
        @ReportedPhoneNumber,
        @ReportedReceiptNumber,
        @ReportedTransactionDate,
        @RawPayload,
        'RECEIVED'
      );
    `);

  return result.recordset[0];
};

/**
 * Match a stored Safaricom callback to its original payment.
 *
 * Security:
 * - Match CheckoutRequestID and MerchantRequestID.
 * - Verify the order reference.
 * - Compare amount and phone when available.
 * - Flag conflicting details for review.
 * - Never update the payment status.
 *
 * A callback is untrusted until separately verified.
 */

/**
 * Match and classify an M-Pesa callback.
 *
 * MATCHED: First callback matching a payment.
 * DUPLICATE: Identical callback already matched.
 * NEEDS_REVIEW: Conflicting information.
 * RECEIVED: Payment not available yet.
 *
 * This function NEVER marks a payment SUCCESS.
 */
const matchCallbackToPayment = async ({ callbackId }) => {
  const id = String(callbackId);
  const callbackIdNumber = Number(id);

  if (
    !/^[1-9]\d*$/.test(id) ||
    !Number.isSafeInteger(callbackIdNumber)
  ) {
    throw new Error("Invalid CallbackID");
  }

  const pool = getPool();

  const transaction = new sql.Transaction(pool);

  await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

  try {
    // 1. Lock and read callback
    const callbackResult = await new sql.Request(transaction)
      .input("CallbackID", sql.BigInt, callbackIdNumber)
      .query(`
        SELECT *
        FROM dbo.MpesaCallbackInbox
          WITH (UPDLOCK, HOLDLOCK)
        WHERE CallbackID = @CallbackID;
      `);

    if (callbackResult.recordset.length !== 1) {
      throw new Error("Callback not found");
    }

    const callback = callbackResult.recordset[0];

    let newStatus = null;
    let matchedPaymentId = null;

    // Only newly received callbacks are classified.
    if (callback.ProcessingStatus === "RECEIVED") {

      // 2. Find original payment
      const paymentResult = await new sql.Request(transaction)
        .input(
          "CheckoutRequestID",
          sql.NVarChar(100),
          callback.CheckoutRequestID
        )
        .query(`
          SELECT *
          FROM dbo.MpesaPayments
            WITH (UPDLOCK, HOLDLOCK)
          WHERE CheckoutRequestID = @CheckoutRequestID;
        `);

      if (paymentResult.recordset.length === 1) {
        const payment = paymentResult.recordset[0];

        const paymentId = Number(payment.PaymentID);

        if (!Number.isSafeInteger(paymentId)) {
          throw new Error("PaymentID exceeds safe integer range");
        }

        // 3. Validate identifying details
        const identifiersMatch =
          payment.MerchantRequestID ===
            callback.MerchantRequestID &&
          payment.OrderID === callback.OrderIDFromUrl;

        const amountMatches =
          callback.ReportedAmount == null ||
          Number(callback.ReportedAmount) ===
            Number(payment.Amount);

        const phoneMatches =
          callback.ReportedPhoneNumber == null ||
          String(callback.ReportedPhoneNumber) ===
            String(payment.PhoneNumber);

        if (
          !identifiersMatch ||
          !amountMatches ||
          !phoneMatches
        ) {
          newStatus = "NEEDS_REVIEW";

        } else {

          // 4. Check for an existing canonical callback
          const existingResult =
            await new sql.Request(transaction)
              .input("PaymentID", sql.BigInt, paymentId)
              .query(`
                SELECT TOP (1) *
                FROM dbo.MpesaCallbackInbox
                  WITH (UPDLOCK, HOLDLOCK)
                WHERE MatchedPaymentID = @PaymentID
                  AND ProcessingStatus IN (
                    'MATCHED',
                    'RECONCILED'
                  )
                ORDER BY CallbackID;
              `);

          if (existingResult.recordset.length > 0) {
            const existing = existingResult.recordset[0];

            // Compare all stored outcome fields.
            const sameValue = (a, b) =>
              a == null && b == null ||
              a != null && b != null &&
                String(a) === String(b);

            const sameOutcome =
              sameValue(
                existing.ResultCode,
                callback.ResultCode
              ) &&
              sameValue(
                existing.ResultDesc,
                callback.ResultDesc
              ) &&
              sameValue(
                existing.ReportedAmount,
                callback.ReportedAmount
              ) &&
              sameValue(
                existing.ReportedPhoneNumber,
                callback.ReportedPhoneNumber
              ) &&
              sameValue(
                existing.ReportedReceiptNumber,
                callback.ReportedReceiptNumber
              ) &&
              sameValue(
                existing.ReportedTransactionDate,
                callback.ReportedTransactionDate
              );

            if (sameOutcome) {
              newStatus = "DUPLICATE";
              matchedPaymentId = paymentId;
            } else {
              newStatus = "NEEDS_REVIEW";
            }

          } else if (
            [
              "PENDING",
              "UNKNOWN",
              "REPORTED_SUCCESS_UNVERIFIED"
            ].includes(payment.Status)
          ) {
            // First eligible callback for this payment.
            newStatus = "MATCHED";
            matchedPaymentId = paymentId;

          } else if (payment.Status !== "INITIATING") {
            // Payment is already in an unexpected state.
            newStatus = "NEEDS_REVIEW";
          }

          // INITIATING stays RECEIVED for later retry.
        }
      }

      // No payment found: leave as RECEIVED.
    }

    // 5. Update callback classification
    if (newStatus !== null) {
      await new sql.Request(transaction)
        .input("CallbackID", sql.BigInt, callbackIdNumber)
        .input("Status", sql.NVarChar(30), newStatus)
        .input("PaymentID", sql.BigInt, matchedPaymentId)
        .query(`
          UPDATE dbo.MpesaCallbackInbox
          SET
            ProcessingStatus = @Status,
            MatchedPaymentID = @PaymentID,
            ProcessedAt =
              CASE
                WHEN @Status = 'DUPLICATE'
                  THEN SYSUTCDATETIME()
                ELSE ProcessedAt
              END
          WHERE CallbackID = @CallbackID
            AND ProcessingStatus = 'RECEIVED';
        `);
    }

    // 6. Read final result
    const result = await new sql.Request(transaction)
      .input("CallbackID", sql.BigInt, callbackIdNumber)
      .query(`
        SELECT
          c.CallbackID,
          c.OrderIDFromUrl,
          c.CheckoutRequestID,
          c.ResultCode,
          c.ProcessingStatus,
          c.MatchedPaymentID,
          p.Status AS PaymentStatus,

          CASE
            WHEN c.ProcessingStatus = 'RECEIVED'
              THEN 'UNMATCHED_RETRY_LATER'
            ELSE c.ProcessingStatus
          END AS MatchOutcome

        FROM dbo.MpesaCallbackInbox AS c
        LEFT JOIN dbo.MpesaPayments AS p
          ON p.PaymentID = c.MatchedPaymentID

        WHERE c.CallbackID = @CallbackID;
      `);

    await transaction.commit();

    return result.recordset[0];

  } catch (error) {
    try {
      await transaction.rollback();
    } catch (rollbackError) {
      console.error(
        "Callback transaction rollback error:",
        rollbackError.message
      );
    }

    throw error;
  }
};



module.exports = {
  saveCallbackEvent,
  matchCallbackToPayment
};
