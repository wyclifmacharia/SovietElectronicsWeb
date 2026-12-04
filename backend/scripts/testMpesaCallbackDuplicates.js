
require("dotenv").config();

const { connectDatabase } = require("../src/config/db");

const {
  createPaymentAttempt,
  markStkPushAccepted
} = require("../src/repositories/mpesaPaymentRepository");

const {
  saveCallbackEvent,
  matchCallbackToPayment
} = require("../src/repositories/mpesaCallbackRepository");

async function runTest() {
  await connectDatabase();

  const n = Date.now();
  const orderId = `SOVIET-DUP-TEST-${n}`;
  const checkoutRequestId = `TEST-DUP-CO-${n}`;
  const merchantRequestId = `TEST-DUP-MR-${n}`;

  // 1. Create payment
  const payment = await createPaymentAttempt({
    orderId,
    phoneNumber: "254700000000",
    amount: 1
  });

  await markStkPushAccepted({
    paymentId: payment.PaymentID,
    checkoutRequestId,
    merchantRequestId
  });

  console.log("Payment created and marked PENDING");

  // Simulated cancellation callback
  const payload = {
    Body: {
      stkCallback: {
        MerchantRequestID: merchantRequestId,
        CheckoutRequestID: checkoutRequestId,
        ResultCode: 1032,
        ResultDesc: "Request Cancelled by user."
      }
    }
  };

  // 2. First callback
  const first = await saveCallbackEvent({
    orderIdFromUrl: orderId,
    payload
  });

  const firstMatch = await matchCallbackToPayment({
    callbackId: first.CallbackID
  });

  console.log("First callback:", firstMatch.MatchOutcome);

  if (firstMatch.MatchOutcome !== "MATCHED") {
    throw new Error("First callback should be MATCHED");
  }

  // 3. Identical duplicate callback
  const duplicate = await saveCallbackEvent({
    orderIdFromUrl: orderId,
    payload
  });

  const duplicateMatch = await matchCallbackToPayment({
    callbackId: duplicate.CallbackID
  });

  console.log(
    "Duplicate callback:",
    duplicateMatch.MatchOutcome
  );

  if (duplicateMatch.MatchOutcome !== "DUPLICATE") {
    throw new Error("Duplicate classification failed");
  }

  // 4. Conflicting callback
  const conflictingPayload = {
    Body: {
      stkCallback: {
        MerchantRequestID: merchantRequestId,
        CheckoutRequestID: checkoutRequestId,
        ResultCode: 0,
        ResultDesc: "Success"
      }
    }
  };

  const conflicting = await saveCallbackEvent({
    orderIdFromUrl: orderId,
    payload: conflictingPayload
  });

  const conflictMatch = await matchCallbackToPayment({
    callbackId: conflicting.CallbackID
  });

  console.log(
    "Conflicting callback:",
    conflictMatch.MatchOutcome
  );

  if (conflictMatch.MatchOutcome !== "NEEDS_REVIEW") {
    throw new Error("Conflict detection failed");
  }

  // 5. Ensure payment status remains unchanged
  if (
    firstMatch.PaymentStatus !== "PENDING" ||
    duplicateMatch.PaymentStatus !== "PENDING"
  ) {
    throw new Error("Payment status changed unexpectedly");
  }

  console.log("MPESA DUPLICATE CALLBACK TEST PASSED");
}

runTest()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Test failed:", error);
    process.exit(1);
  });
