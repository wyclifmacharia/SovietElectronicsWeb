
const sql = require("mssql");
const { getPool } = require("../config/db");

/**
 * Create a new M-Pesa payment attempt.
 *
 * A payment is recorded as INITIATING before
 * requesting STK Push from Safaricom.
 */
const createPaymentAttempt = async ({
  orderId,
  phoneNumber,
  amount
}) => {
  if (
    !orderId ||
    typeof orderId !== "string" ||
    orderId.length > 64 ||
    !/^254[17]\d{8}$/.test(phoneNumber) ||
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    throw new Error("Invalid M-Pesa payment details");
  }

  const pool = getPool();

  const result = await pool
    .request()
    .input("OrderID", sql.NVarChar(64), orderId)
    .input("PhoneNumber", sql.NVarChar(20), phoneNumber)
    .input("Amount", sql.Decimal(18, 2), amount)
    .query(`
      INSERT INTO dbo.MpesaPayments
      (
        OrderID,
        PhoneNumber,
        Amount,
        Status
      )
      OUTPUT
        INSERTED.PaymentID,
        INSERTED.OrderID,
        INSERTED.PhoneNumber,
        INSERTED.Amount,
        INSERTED.Status,
        INSERTED.CreatedAt
      VALUES
      (
        @OrderID,
        @PhoneNumber,
        @Amount,
        'INITIATING'
      );
    `);

  return result.recordset[0];
};

/**
 * Update payment after Safaricom accepts STK Push.
 *
 * Only INITIATING records may transition to PENDING.
 * This does not mean the payment has succeeded.
 */
const markStkPushAccepted = async ({
  paymentId,
  checkoutRequestId,
  merchantRequestId
}) => {
    const paymentIdNumber = Number (paymentId);

  if (
    !Number.isSafeInteger(paymentIdNumber) ||
    paymentIdNumber <= 0 ||
    typeof checkoutRequestId !== "string" ||
    !checkoutRequestId.trim() ||
    checkoutRequestId.length > 100 ||
    typeof merchantRequestId !== "string" ||
    !merchantRequestId.trim() ||
    merchantRequestId.length > 100
  ) {
    throw new Error("Invalid STK Push payment details");
  }

  const pool = getPool();

  const result = await pool
    .request()
    .input("PaymentID", sql.BigInt, paymentIdNumber)
    .input(
      "CheckoutRequestID",
      sql.NVarChar(100),
      checkoutRequestId
    )
    .input(
      "MerchantRequestID",
      sql.NVarChar(100),
      merchantRequestId
    )
    .query(`
      UPDATE dbo.MpesaPayments
      SET
        CheckoutRequestID = @CheckoutRequestID,
        MerchantRequestID = @MerchantRequestID,
        Status = 'PENDING',
        UpdatedAt = SYSUTCDATETIME()

      OUTPUT
        INSERTED.PaymentID,
        INSERTED.OrderID,
        INSERTED.CheckoutRequestID,
        INSERTED.MerchantRequestID,
        INSERTED.Status,
        INSERTED.UpdatedAt

      WHERE
        PaymentID = @PaymentID
        AND Status = 'INITIATING';
    `);

  if (result.recordset.length !== 1) {
    throw new Error(
      "Payment record not found or already processed"
    );
  }

  return result.recordset[0];
};

/**
 * Record an unsuccessful or uncertain
 * STK Push initiation.
 *
 * FAILED: Safaricom explicitly rejected initiation.
 * UNKNOWN: Final initiation outcome cannot be established.
 *
 * Never overwrite a PENDING or completed payment.
 */

const markInitiationOutcome = async ({
  paymentId,
  status,
  reason,
  checkoutRequestId = null,
  merchantRequestId = null
}) => {
  const paymentIdNumber = Number(paymentId);

  if (
    !/^[1-9]\d*$/.test(String(paymentId)) ||
    !Number.isSafeInteger(paymentIdNumber) ||
    paymentIdNumber <= 0
  ) {
    throw new Error("Invalid PaymentID");
  }

  if (!["FAILED", "UNKNOWN"].includes(status)) {
    throw new Error("Invalid initiation outcome status");
  }

  if (
    typeof reason !== "string" ||
    !reason.trim() ||
    reason.length > 500
  ) {
    throw new Error("Invalid initiation outcome reason");
  }

  for (const id of [checkoutRequestId, merchantRequestId]) {
    if (
      id !== null &&
      (
        typeof id !== "string" ||
        !id.trim() ||
        id.length > 100
      )
    ) {
      throw new Error("Invalid Safaricom request identifier");
    }
  }

  const pool = getPool();

  const result = await pool
    .request()
    .input("PaymentID", sql.BigInt, paymentIdNumber)
    .input("Status", sql.NVarChar(40), status)
    .input("ResultDesc", sql.NVarChar(500), reason.trim())
    .input(
      "CheckoutRequestID",
      sql.NVarChar(100),
      checkoutRequestId
    )
    .input(
      "MerchantRequestID",
      sql.NVarChar(100),
      merchantRequestId
    )
    .query(`
      UPDATE dbo.MpesaPayments
      SET
        Status = @Status,
        ResultDesc = @ResultDesc,
        CheckoutRequestID =
          COALESCE(@CheckoutRequestID, CheckoutRequestID),
        MerchantRequestID =
          COALESCE(@MerchantRequestID, MerchantRequestID),
        UpdatedAt = SYSUTCDATETIME()

      OUTPUT
        INSERTED.PaymentID,
        INSERTED.OrderID,
        INSERTED.CheckoutRequestID,
        INSERTED.MerchantRequestID,
        INSERTED.Status,
        INSERTED.ResultDesc

      WHERE PaymentID = @PaymentID
        AND Status = 'INITIATING'
        AND CheckoutRequestID IS NULL;
    `);

  if (result.recordset.length !== 1) {
    throw new Error(
      "Payment not found or no longer eligible for update"
    );
  }

  return result.recordset[0];
};




module.exports = {
  createPaymentAttempt,
  markStkPushAccepted,
  markInitiationOutcome
};
