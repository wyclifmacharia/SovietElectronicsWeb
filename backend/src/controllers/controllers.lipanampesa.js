
const STK_PUSH_URL =
  "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest";

const STK_QUERY_URL =
  "https://sandbox.safaricom.co.ke/mpesa/stkpushquery/v1/query";

  const {saveCallbackEvent} = require("../repositories/mpesaCallbackRepository");

const { getTimestamp } = require("../utils/utils.timestamp.js");
const {createPaymentAttempt,markStkPushAccepted,markInitiationOutcome
} = require("../repositories/mpesaPaymentRepository");
const {matchCallbackToPayment} = require("../repositories/mpesaCallbackRepository");

// Generate Safaricom STK password
const generatePassword = (timestamp) => {
  return Buffer.from(
    `${process.env.BUSINESS_SHORT_CODE}${process.env.PASS_KEY}${timestamp}`
  ).toString("base64");
};


// Send a JSON request to Safaricom
const sendSafaricomRequest = async (url, token, payload) => {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000)
  });

  const data = await response.json().catch(() => ({}));

  return {
    ok: response.ok,
    status: response.status,
    data
  };
};

// Validate basic configuration
const hasMpesaConfig = () => {
  return Boolean(
    process.env.BUSINESS_SHORT_CODE &&
    process.env.PASS_KEY
  );
};

// 1. INITIATE STK PUSH
// POST /api/stkPush


const initiateSTKPush = async (req, res) => {

  let paymentId = null;
  let checkoutRequestId = null;
  let merchantRequestId = null;
  let requestStarted = false;

  try {
    const { amount, phone, Order_ID } = req.body || {};

    const paymentAmount = Number(amount);
    const phoneNumber = String(phone ?? "").trim();
    const orderId = String(Order_ID ?? "").trim();

    // 1. Validate request
    if (
      !Number.isSafeInteger(paymentAmount) ||
      paymentAmount <= 0 ||
      !/^254[17]\d{8}$/.test(phoneNumber) ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(orderId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid amount, phone number or Order_ID"
      });
    }

    if (!hasMpesaConfig()) {
      return res.status(500).json({
        success: false,
        message: "M-Pesa configuration is incomplete"
      });
    }

    // 2. Validate callback URL
    const callbackBase = (
      process.env.MPESA_CALLBACK_BASE_URL || ""
    ).replace(/\/+$/, "");

    let callbackUrl;

    try {
      const parsedUrl = new URL(callbackBase);

      if (parsedUrl.protocol !== "https:") {
        throw new Error("HTTPS is required");
      }

      callbackUrl =
        `${callbackBase}/api/stkPushCallback/` +
        encodeURIComponent(orderId);

    } catch {
      return res.status(500).json({
        success: false,
        message: "Valid HTTPS M-Pesa callback URL is required"
      });
    }

    // 3. Create payment attempt in SQL Server
    const payment = await createPaymentAttempt({
      orderId,
      phoneNumber,
      amount: paymentAmount
    });

    paymentId = payment.PaymentID;

    console.log("Payment attempt created:", {
      paymentId,
      orderId,
      status: "INITIATING"
    });

    // 4. Prepare STK Push
    const timestamp = getTimestamp();
    const password = generatePassword(timestamp);

    const payload = {
      BusinessShortCode: process.env.BUSINESS_SHORT_CODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: paymentAmount,
      PartyA: phoneNumber,
      PartyB: process.env.BUSINESS_SHORT_CODE,
      PhoneNumber: phoneNumber,
      CallBackURL: callbackUrl,
      AccountReference: "SOVIET",
      TransactionDesc: "Soviet order payment"
    };

    // 5. Send payment request
    requestStarted = true;

    const { ok, data } = await sendSafaricomRequest(
      STK_PUSH_URL,
      req.safaricom_access_token,
      payload
    );

    checkoutRequestId =
      typeof data?.CheckoutRequestID === "string"
        ? data.CheckoutRequestID
        : null;

    merchantRequestId =
      typeof data?.MerchantRequestID === "string"
        ? data.MerchantRequestID
        : null;

    // 6. Determine whether initiation was accepted
    const accepted =
      ok &&
      String(data?.ResponseCode) === "0" &&
      Boolean(checkoutRequestId) &&
      Boolean(merchantRequestId);

    if (!accepted) {

      // An explicit business rejection with no checkout ID
      // is different from an ambiguous network/API response.
      const explicitlyRejected =
        ok &&
        data?.ResponseCode != null &&
        String(data.ResponseCode) !== "0" &&
        !checkoutRequestId;

      const outcomeStatus = explicitlyRejected
        ? "FAILED"
        : "UNKNOWN";

      const reason = explicitlyRejected
        ? `Safaricom rejected initiation. ResponseCode: ${data.ResponseCode}`
        : "STK Push initiation outcome could not be confirmed";

      await markInitiationOutcome({
        paymentId,
        status: outcomeStatus,
        reason,
        checkoutRequestId,
        merchantRequestId
      });

      console.warn("STK Push initiation not accepted:", {
        paymentId,
        status: outcomeStatus
      });

      return res.status(explicitlyRejected ? 502 : 503).json({
        success: false,
        message: explicitlyRejected
          ? "Safaricom rejected STK Push initiation"
          : "STK Push initiation outcome is uncertain",
        paymentId,
        checkoutRequestId,
        paymentStatus: outcomeStatus
      });
    }

    // 7. Update SQL Server to PENDING
    const updatedPayment = await markStkPushAccepted({
      paymentId,
      checkoutRequestId,
      merchantRequestId
    });

    console.log("STK Push accepted:", {
      paymentId,
      checkoutRequestId,
      status: updatedPayment.Status
    });

    // 8. Return successful initiation
    return res.status(200).json({
      ...data,
      paymentId,
      paymentStatus: "PENDING"
    });

  } catch (error) {

    console.error("STK Push processing error:", {
      paymentId,
      checkoutRequestId,
      message: error.message
    });

    let recordedStatus = "UNKNOWN";

    // 9. Attempt to record the error safely
    if (paymentId !== null) {
      try {
        const outcomeStatus = requestStarted
          ? "UNKNOWN"
          : "FAILED";

        await markInitiationOutcome({
          paymentId,
          status: outcomeStatus,
          reason: requestStarted
            ? "Initiation outcome uncertain; reconciliation required"
            : "Local error before STK Push request was sent",
          checkoutRequestId,
          merchantRequestId
        });

        recordedStatus = outcomeStatus;

      } catch (recordError) {
        // Do not overwrite an existing PENDING or
        // completed payment.
        console.error(
          "Unable to record initiation outcome:",
          recordError.message
        );
      }
    }

    // Never automatically retry an uncertain payment.
    return res.status(503).json({
      success: false,
      message: "Payment initiation could not be completed safely",
      paymentId,
      checkoutRequestId,
      paymentStatus: recordedStatus
    });
  }
};


// 2. HANDLE SAFARICOM CALLBACK
// POST /api/stkPushCallback/:Order_ID

/**
 * Receive and persist Safaricom STK Push callbacks.
 *
 * POST /api/stkPushCallback/:Order_ID
 *
 * This endpoint records untrusted callback data.
 * Payment reconciliation happens separately.
 */
const stkPushCallback = async (req, res) => {
  try {
    // 1. Extract order reference
    const { Order_ID } = req.params;

    // 2. Extract callback payload
    const callback = req.body?.Body?.stkCallback;

    // 3. Validate order reference
    if (
      typeof Order_ID !== "string" ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(Order_ID)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid callback order reference"
      });
    }

    // 4. Validate callback structure
    if (!callback || typeof callback !== "object") {
      return res.status(400).json({
        success: false,
        message: "Invalid M-Pesa callback payload"
      });
    }

    const {
      MerchantRequestID,
      CheckoutRequestID,
      ResultCode,
      ResultDesc
    } = callback;

    // 5. Validate required Safaricom fields
    if (
      typeof MerchantRequestID !== "string" ||
      !MerchantRequestID.trim() ||
      MerchantRequestID.length > 100 ||
      typeof CheckoutRequestID !== "string" ||
      !CheckoutRequestID.trim() ||
      CheckoutRequestID.length > 100 ||
      ResultCode === null ||
      ResultCode === undefined ||
      String(ResultCode).trim() === "" ||
      !Number.isInteger(Number(ResultCode))
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing or invalid Safaricom callback details"
      });
    }

    console.log("M-Pesa callback received:", {
      orderId: Order_ID,
      checkoutRequestId: CheckoutRequestID,
      resultCode: ResultCode
    });

    // 6. SAVE CALLBACK TO SQL SERVER
    // Do not acknowledge until persistence succeeds.
    const savedCallback = await saveCallbackEvent({
      orderIdFromUrl: Order_ID,
      payload: req.body
    });

    console.log("M-Pesa callback saved:", {
      callbackId: savedCallback.CallbackID,
      checkoutRequestId: savedCallback.CheckoutRequestID,
      processingStatus: savedCallback.ProcessingStatus
    });

    // 7. Log outcome without changing payment status
    if (Number(ResultCode) === 0) {
      console.log(
        "M-Pesa reported successful payment; reconciliation required"
      );
    } else {
      console.log("M-Pesa reported unsuccessful payment:", {
        resultCode: ResultCode,
        resultDescription: ResultDesc
      });
    }

    try {
  const match = await matchCallbackToPayment({
    callbackId: savedCallback.CallbackID
  });

  console.log("Callback matching outcome:", {
    callbackId: savedCallback.CallbackID,
    outcome: match.MatchOutcome
  });

} catch (matchError) {
  console.error(
    "Callback saved but matching deferred:",
    matchError.message
  );
}

    // 8. Acknowledge successfully saved callback
    return res.status(200).json({
      ResultCode: 0,
      ResultDesc: "Accepted"
    });

  } catch (error) {
    console.error(
      "M-Pesa callback persistence error:",
      error.message
    );

    // Never acknowledge successful persistence
    // when the database operation failed.
    return res.status(503).json({
      success: false,
      message: "Unable to persist M-Pesa callback"
    });
  }
};


// 3. QUERY PAYMENT STATUS
// POST /api/confirmPayment/:CheckoutRequestID
const confirmPayment = async (req, res) => {
  try {
    const { CheckoutRequestID } = req.params;

    if (!CheckoutRequestID) {
      return res.status(400).json({
        success: false,
        message: "CheckoutRequestID is required"
      });
    }

    if (!hasMpesaConfig()) {
      return res.status(500).json({
        success: false,
        message: "M-Pesa configuration is incomplete"
      });
    }

    const timestamp = getTimestamp();
    const password = generatePassword(timestamp);

    const payload = {
      BusinessShortCode: process.env.BUSINESS_SHORT_CODE,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID
    };

    const { ok, data } = await sendSafaricomRequest(
      STK_QUERY_URL,
      req.safaricom_access_token,
      payload
    );

    if (
      !ok ||
      (data.ResponseCode != null &&
        String(data.ResponseCode) !== "0")
    ) {
      return res.status(502).json({
        success: false,
        message: "Unable to confirm payment with Safaricom",
        safaricomResponse: data
      });
    }

    let paymentStatus = "PENDING";

    if (data.ResultCode != null) {
      paymentStatus =
        Number(data.ResultCode) === 0
          ? "REPORTED_SUCCESS_UNVERIFIED"
          : "FAILED";
    }

    return res.status(200).json({
      ...data,
      paymentStatus
    });

  } catch (error) {
    console.error("Payment confirmation error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to query M-Pesa payment status"
    });
  }
};


// CommonJS exports
module.exports = {
  initiateSTKPush,
  stkPushCallback,
  confirmPayment

};
