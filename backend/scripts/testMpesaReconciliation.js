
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

const {
  reconcileVerifiedStkQuery
} = require("../src/repositories/mpesaReconciliationRepository");

async function testScenario(resultCode, expectedStatus) {
  const n = `${Date.now()}-${resultCode}`;

  const orderId = `SOVIET-RECON-TEST-${n}`;
  const checkoutRequestId = `TEST-RECON-CO-${n}`;
  const merchantRequestId = `TEST-RECON-MR-${n}`;

  // 1. Create payment
  const payment = await createPaymentAttempt({
    orderId,
    phoneNumber: "254700000000",
    amount: 1
  });

  // 2. Simulate accepted STK Push
  await markStkPushAccepted({
    paymentId: payment.PaymentID,
    checkoutRequestId,
    merchantRequestId
  });

  // 3. Simulate callback
  const callback = await saveCallbackEvent({
    orderIdFromUrl: orderId,
    payload: {
      Body: {
        stkCallback: {
          MerchantRequestID: merchantRequestId,
          CheckoutRequestID: checkoutRequestId,
          ResultCode: resultCode,
          ResultDesc: resultCode === 0
            ? "Success"
            : "Request Cancelled by user.",
          ...(resultCode === 0 ? {
            CallbackMetadata: {
              Item: [
                { Name: "Amount", Value: 1 },
                { Name: "PhoneNumber", Value: 254700000000 },
                { Name: "MpesaReceiptNumber", Value: `TEST-${n}` },
                { Name: "TransactionDate", Value: 20261030120000 }
              ]
            }
          } : {})
        }
      }
    }
  });

  // 4. Match callback
  const match = await matchCallbackToPayment({
    callbackId: callback.CallbackID
  });

  if (match.MatchOutcome !== "MATCHED") {
    throw new Error("Callback matching failed");
  }

  // 5. Simulate an authenticated query response.
  // TEST ONLY: Never accept such data from an HTTP client.
  const query = {
    ResponseCode: "0",
    MerchantRequestID: merchantRequestId,
    CheckoutRequestID: checkoutRequestId,
    ResultCode: String(resultCode),
    ResultDesc: resultCode === 0
      ? "Success"
      : "Request Cancelled by user."
  };

  const reconciled = await reconcileVerifiedStkQuery({
    checkoutRequestId,
    query
  });

  console.log(reconciled);

  if (reconciled.paymentStatus !== expectedStatus) {
    throw new Error(
      `Expected ${expectedStatus}, got ${reconciled.paymentStatus}`
    );
  }

  return reconciled;
}

async function main() {
  await connectDatabase();

  await testScenario(1032, "FAILED");
  console.log("CANCELLATION RECONCILIATION PASSED");

  await testScenario(0, "REPORTED_SUCCESS_UNVERIFIED");
  console.log("SUCCESS VERIFICATION SAFEGUARD PASSED");

  console.log("MPESA RECONCILIATION TEST PASSED");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
