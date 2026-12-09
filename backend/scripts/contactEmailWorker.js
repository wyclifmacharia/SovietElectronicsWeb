const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const {
  connectDatabase,
} = require("../src/config/db");

const {
  getContactTestEmail,
  recoverExpiredContactClaims,
  processOneContactEmail,
} = require("../src/services/contactEmailService");

const POLL_INTERVAL_MS = 15000;

let processing = false;

// ==========================================
// PROCESS ONE CONTACT EMAIL CYCLE
// ==========================================

const runContactEmailCycle = async () => {
  if (processing) {
    return;
  }

  processing = true;

  try {
    const recovered =
      await recoverExpiredContactClaims();

    if (recovered > 0) {
      console.warn(
        `CONTACT EMAIL REVIEW REQUIRED: ${recovered} expired claims`
      );
    }

    const result = await processOneContactEmail();

    if (result.outcome === "SENT") {
      console.log(
        `CONTACT EMAIL SENT | Notification ID: ${result.notificationId} | Message ID: ${result.contactMessageId}`
      );
    }

    if (result.outcome === "FAILED") {
      console.warn(
        `CONTACT EMAIL FAILED | Notification ID: ${result.notificationId} | ${result.errorCode}`
      );

      if (result.retryScheduled) {
        console.log(
          `CONTACT EMAIL RETRY SCHEDULED | ID: ${result.notificationId}`
        );
      } else {
        console.warn(
          `CONTACT EMAIL REQUIRES REVIEW | ID: ${result.notificationId}`
        );
      }
    }

  } catch (error) {
    console.error(
      "Contact email worker error:",
      error.code || error.message
    );

  } finally {
    processing = false;
  }
};

// ==========================================
// START CONTACT EMAIL WORKER
// ==========================================

const startWorker = async () => {
  const testEmail = getContactTestEmail();

  await connectDatabase();

  console.log(
    "CONTACT EMAIL WORKER STARTED"
  );

  console.log(
    "SMTP Sender:",
    process.env.BOOKING_SMTP_USER
  );

  console.log(
    "Test Recipient:",
    testEmail
  );

  console.log(
    "Polling Interval:",
    POLL_INTERVAL_MS,
    "milliseconds"
  );

  await runContactEmailCycle();

  setInterval(() => {
    void runContactEmailCycle();
  }, POLL_INTERVAL_MS);
};

startWorker().catch((error) => {
  console.error(
    "Could not start contact email worker:",
    error.message
  );

  process.exitCode = 1;
});