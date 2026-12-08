const path = require("path");

// Load backend environment configuration.
require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const {
  connectDatabase,
} = require("../src/config/db");

const {
  processOneTestBookingEmail,
  recoverExpiredTestClaims,
} = require("../src/services/bookingEmailService");

const POLL_INTERVAL_MS = 15000;

let processing = false;

// =============================================
// PROCESS A SINGLE QUEUE ITEM
// =============================================

const runEmailCycle = async () => {
  if (processing) {
    return;
  }

  processing = true;

  try {
    // Move expired claims into manual review.
    const recovered = await recoverExpiredTestClaims();

    if (recovered > 0) {
      console.warn(
        `Notifications requiring manual review: ${recovered}`
      );
    }

    const result = await processOneTestBookingEmail();

    if (result.outcome === "SENT") {
      console.log(
        `EMAIL SENT | ID: ${result.notificationId} | Event: ${result.eventType}`
      );
    }

    if (result.outcome === "FAILED") {
      console.warn(
        `EMAIL FAILED | ID: ${result.notificationId} | ${result.errorCode}`
      );

      if (result.retryScheduled) {
        console.log(
          `Automatic retry scheduled for notification ${result.notificationId}`
        );
      } else {
        console.warn(
          `Notification ${result.notificationId} requires review or has exhausted retries`
        );
      }
    }

  } catch (error) {
    console.error(
      "Booking email worker error:",
      error.code || error.message
    );

  } finally {
    processing = false;
  }
};

// =============================================
// START WORKER
// =============================================

const startWorker = async () => {
  if (
    process.env.BOOKING_NOTIFICATION_TEST_MODE !== "true"
  ) {
    throw new Error(
      "This test worker requires BOOKING_NOTIFICATION_TEST_MODE=true"
    );
  }

  await connectDatabase();

  console.log(
    "BOOKING EMAIL WORKER STARTED"
  );

  console.log(
    "Test recipient:",
    process.env.BOOKING_NOTIFICATION_TEST_EMAIL
  );

  console.log(
    "Polling interval:",
    POLL_INTERVAL_MS,
    "milliseconds"
  );

  await runEmailCycle();

  setInterval(() => {
    runEmailCycle();
  }, POLL_INTERVAL_MS);
};

startWorker().catch((error) => {
  console.error(
    "Unable to start booking email worker:",
    error.message
  );

  process.exitCode = 1;
});