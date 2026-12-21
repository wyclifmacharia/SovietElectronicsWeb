
const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const {
  connectDatabase,
} = require("../src/config/db");

const {
  processOneProductionBookingEmail,
  recoverExpiredProductionClaims,
} = require("../src/services/bookingProductionEmailService");

const POLL_INTERVAL_MS = 15000;

let processing = false;

async function runEmailCycle() {
  if (processing) return;

  processing = true;

  try {
    const recovered =
      await recoverExpiredProductionClaims();

    if (recovered > 0) {
      console.warn(
        `BOOKING REVIEW REQUIRED: ${recovered} expired claims`
      );
    }

    const result =
      await processOneProductionBookingEmail();

    if (result.outcome === "SENT") {
      console.log(
        `BOOKING EMAIL SENT | ID: ${result.notificationId} | Event: ${result.eventType}`
      );
    }

    if (result.outcome === "FAILED") {
      console.warn(
        `BOOKING EMAIL FAILED | ID: ${result.notificationId} | ${result.errorCode}`
      );

      if (result.retryScheduled) {
        console.log(
          "Booking notification retry scheduled"
        );
      } else {
        console.warn(
          "Booking notification requires review"
        );
      }
    }
  } catch (error) {
    console.error(
      "Production booking worker error:",
      error.code || error.message
    );
  } finally {
    processing = false;
  }
}

async function startWorker() {
  if (
    process.env.BOOKING_PRODUCTION_ENABLED !== "true"
  ) {
    console.log(
      "BOOKING PRODUCTION WORKER DISABLED"
    );
    return;
  }

  if (
    process.env.BOOKING_NOTIFICATION_TEST_MODE === "true"
  ) {
    throw new Error(
      "Disable booking test mode before production"
    );
  }

  const boundary =
    process.env.BOOKING_PRODUCTION_AFTER_ID;

  if (
    !boundary ||
    !/^\d+$/.test(boundary) ||
    !Number.isSafeInteger(Number(boundary))
  ) {
    throw new Error(
      "Invalid production booking boundary"
    );
  }

  await connectDatabase();

  console.log("BOOKING PRODUCTION WORKER STARTED");
  console.log("Historical notification boundary:", boundary);
  console.log("Polling interval:", POLL_INTERVAL_MS);

  await runEmailCycle();

  setInterval(() => {
    void runEmailCycle();
  }, POLL_INTERVAL_MS);
}

startWorker().catch((error) => {
  console.error(
    "Could not start production booking worker:",
    error.message
  );

  process.exitCode = 1;
});
