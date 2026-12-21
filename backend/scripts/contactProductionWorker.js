const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const {
  connectDatabase,
} = require("../src/config/db");

const {
  getProductionConfig,
  processOneProductionContactEmail,
  recoverExpiredProductionContactClaims,
} = require("../src/services/contactProductionEmailService");

const POLL_INTERVAL_MS = 15000;

let processing = false;

// =============================================
// PROCESS CONTACT NOTIFICATION CYCLE
// =============================================

async function runContactEmailCycle() {
  if (processing) return;

  processing = true;

  try {
    const recovered =
      await recoverExpiredProductionContactClaims();

    if (recovered > 0) {
      console.warn(
        "CONTACT REVIEW REQUIRED: " +
          recovered +
          " expired claims"
      );
    }

    const result =
      await processOneProductionContactEmail();

    if (result.outcome === "SENT") {
      console.log(
        "CONTACT EMAIL SENT | ID: " +
          result.notificationId +
          " | Message ID: " +
          result.contactMessageId
      );
    }

    if (result.outcome === "FAILED") {
      console.warn(
        "CONTACT EMAIL FAILED | ID: " +
          result.notificationId +
          " | " +
          result.errorCode
      );

      if (result.retryScheduled) {
        console.log(
          "CONTACT EMAIL RETRY SCHEDULED | ID: " +
            result.notificationId
        );
      } else {
        console.warn(
          "CONTACT EMAIL REQUIRES REVIEW | ID: " +
            result.notificationId
        );
      }
    }
  } catch (error) {
    console.error(
      "Production contact worker error:",
      error.code || error.message
    );
  } finally {
    processing = false;
  }
}

// =============================================
// START PRODUCTION CONTACT WORKER
// =============================================

async function startWorker() {
  if (
    process.env.CONTACT_PRODUCTION_ENABLED !== "true"
  ) {
    console.log(
      "CONTACT PRODUCTION WORKER DISABLED"
    );

    return;
  }

  const { boundary } = getProductionConfig();

  await connectDatabase();

  console.log(
    "CONTACT PRODUCTION WORKER STARTED"
  );

  console.log(
    "Historical notification boundary:",
    boundary
  );

  console.log(
    "Polling interval:",
    POLL_INTERVAL_MS,
    "milliseconds"
  );

  await runContactEmailCycle();

  setInterval(() => {
    void runContactEmailCycle();
  }, POLL_INTERVAL_MS);
}

startWorker().catch((error) => {
  console.error(
    "Could not start production contact worker:",
    error.message
  );

  process.exitCode = 1;
});