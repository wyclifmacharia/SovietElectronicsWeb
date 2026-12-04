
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

const runTest = async () => {
  await connectDatabase();

  const testId = Date.now();

  const orderId = `SOVIET-MATCH-TEST-${testId}`;
  const checkoutRequestId = `TEST-MATCH-CO-${testId}`;
  const merchantRequestId = `TEST-MATCH-MR-${testId}`;

  // Step 1: Create test payment
  const payment = await createPaymentAttempt({
    orderId,
    phoneNumber: "254700000000",
    amount: 1
  });

  console.log("Payment created:", payment.PaymentID);

  // Step 2: Simulate accepted STK Push
  await markStkPushAccepted({
    paymentId: payment.PaymentID,
    checkoutRequestId,
    merchantRequestId
  });

  console.log("Payment marked PENDING");

  // Step 3: Save simulated cancellation callback
  const callback = await saveCallbackEvent({
    orderIdFromUrl: orderId,
    payload: {
      Body: {
        stkCallback: {
          MerchantRequestID: merchantRequestId,
          CheckoutRequestID: checkoutRequestId,
          ResultCode: 1032,
          ResultDesc: "TEST ONLY - Customer cancelled"
        }
      }
    }
  });

  console.log("Callback saved:", callback.CallbackID);

  // Step 4: Match callback to payment
  const match = await matchCallbackToPayment({
    callbackId: callback.CallbackID
  });

  console.log("Matching result:", match);

  // Step 5: Verify matching
  if (
    match.ProcessingStatus !== "MATCHED" ||
    String(match.MatchedPaymentID) !==
      String(payment.PaymentID) ||
    match.PaymentStatus !== "PENDING"
  ) {
    throw new Error("Callback matching test failed");
  }

  console.log("MPESA CALLBACK MATCHING TEST PASSED");
};

runTest()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Test failed:", error);
    process.exit(1);
  });
