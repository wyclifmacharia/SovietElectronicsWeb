
const sql = require("mssql");
const { getPool } = require("../config/db");

/**
 * Reconcile an STK Push using a response obtained
 * directly from Safaricom by trusted server-side code.
 *
 * Never pass client-supplied query data here.
 * Never automatically mark an order as PAID.
 */
const reconcileVerifiedStkQuery = async ({
  checkoutRequestId,
  query
}) => {
  if (
    typeof checkoutRequestId !== "string" ||
    !checkoutRequestId.trim() ||
    checkoutRequestId.length > 100 ||
    !query ||
    String(query.ResponseCode) !== "0" ||
    query.CheckoutRequestID !== checkoutRequestId ||
    typeof query.MerchantRequestID !== "string" ||
    !Number.isInteger(Number(query.ResultCode)) ||
    query.ResultCode == null ||
    String(query.ResultCode).trim() === ""
  ) {
    throw new Error("Invalid or unconfirmed Safaricom query");
  }

  const resultCode = Number(query.ResultCode);

  if (
    resultCode < -2147483648 ||
    resultCode > 2147483647
  ) {
    throw new Error("Invalid Safaricom ResultCode");
  }

  const pool = getPool();
  const transaction = new sql.Transaction(pool);

  await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

  try {
    // 1. Lock original payment
    const paymentResult = await new sql.Request(transaction)
      .input("CheckoutRequestID", sql.NVarChar(100), checkoutRequestId)
      .query(`
        SELECT *
        FROM dbo.MpesaPayments WITH (UPDLOCK, HOLDLOCK)
        WHERE CheckoutRequestID = @CheckoutRequestID;
      `);

    if (paymentResult.recordset.length !== 1) {
      throw new Error("Original payment not found");
    }

    const payment = paymentResult.recordset[0];

    if (payment.MerchantRequestID !== query.MerchantRequestID) {
      throw new Error("Safaricom merchant identifier mismatch");
    }

    const paymentId = Number(payment.PaymentID);

    if (!Number.isSafeInteger(paymentId)) {
      throw new Error("PaymentID exceeds safe integer range");
    }

    // 2. Fetch canonical matched callback
    const callbackResult = await new sql.Request(transaction)
      .input("PaymentID", sql.BigInt, paymentId)
      .query(`
        SELECT TOP (1) *
        FROM dbo.MpesaCallbackInbox WITH (UPDLOCK, HOLDLOCK)
        WHERE MatchedPaymentID = @PaymentID
          AND ProcessingStatus IN ('MATCHED', 'RECONCILED')
        ORDER BY CallbackID;
      `);

    const callback = callbackResult.recordset[0] || null;

    let newStatus = payment.Status;
    let outcome = "UNCHANGED";

    // 3. Check whether the payment was already finalized
    if (["SUCCESS", "FAILED"].includes(payment.Status)) {
      outcome = "ALREADY_FINALIZED";

    } else if (
      callback &&
      Number(callback.ResultCode) !== resultCode
    ) {
      // The callback and authenticated query disagree.
      // Do not grant payment success or automatically fail it.
      outcome = "NEEDS_REVIEW";

      await new sql.Request(transaction)
        .input("CallbackID", sql.BigInt, Number(callback.CallbackID))
        .query(`
          UPDATE dbo.MpesaCallbackInbox
          SET ProcessingStatus = 'NEEDS_REVIEW'
          WHERE CallbackID = @CallbackID
            AND ProcessingStatus = 'MATCHED';
        `);

    } else if (resultCode === 0) {
      // Safaricom reports success, but its STK query
      // does not independently confirm the amount
      // and receipt reported by the public callback.
      newStatus = "REPORTED_SUCCESS_UNVERIFIED";
      outcome = newStatus;

    } else {
      // Authenticated Safaricom query confirms a
      // non-successful outcome.
      newStatus = "FAILED";
      outcome = newStatus;
    }

    // 4. Update the payment only for a supported transition
    if (
      !["NEEDS_REVIEW", "ALREADY_FINALIZED"].includes(outcome)
    ) {
      await new sql.Request(transaction)
        .input("PaymentID", sql.BigInt, paymentId)
        .input("Status", sql.NVarChar(40), newStatus)
        .input("ResultCode", sql.Int, resultCode)
        .input(
          "ResultDesc",
          sql.NVarChar(500),
          String(query.ResultDesc || "").slice(0, 500)
        )
        .query(`
          UPDATE dbo.MpesaPayments
          SET
            Status = @Status,
            ResultCode = @ResultCode,
            ResultDesc = @ResultDesc,
            VerifiedAt = CASE
              WHEN @Status = 'FAILED'
                THEN COALESCE(VerifiedAt, SYSUTCDATETIME())
              ELSE VerifiedAt
            END,
            UpdatedAt = SYSUTCDATETIME()
          WHERE PaymentID = @PaymentID
            AND Status IN (
              'PENDING',
              'UNKNOWN',
              'REPORTED_SUCCESS_UNVERIFIED'
            );
        `);

      // A verified failure can complete reconciliation
      // when the callback agrees with the query.
      if (newStatus === "FAILED" && callback) {
        await new sql.Request(transaction)
          .input("CallbackID", sql.BigInt, Number(callback.CallbackID))
          .query(`
            UPDATE dbo.MpesaCallbackInbox
            SET
              ProcessingStatus = 'RECONCILED',
              ProcessedAt = SYSUTCDATETIME()
            WHERE CallbackID = @CallbackID
              AND ProcessingStatus = 'MATCHED';
          `);
      }
    }

    await transaction.commit();

    return {
      paymentId: String(payment.PaymentID),
      checkoutRequestId,
      previousStatus: payment.Status,
      paymentStatus: newStatus,
      reconciliationOutcome: outcome
    };

  } catch (error) {
    try {
      await transaction.rollback();
    } catch (rollbackError) {
      console.error("Reconciliation rollback failed:", rollbackError.message);
    }

    throw error;
  }
};

module.exports = {
  reconcileVerifiedStkQuery
};
