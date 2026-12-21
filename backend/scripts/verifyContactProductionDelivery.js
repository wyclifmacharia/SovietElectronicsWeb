const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const {
  connectDatabase,
  getPool,
} = require("../src/config/db");

const {
  processOneProductionContactEmail,
} = require(
  "../src/services/contactProductionEmailService"
);

function validateArguments() {
  const rawId = process.argv[2] || "";
  const confirmation = process.argv[3] || "";

  if (
    !/^\d+$/.test(rawId) ||
    !Number.isSafeInteger(Number(rawId)) ||
    Number(rawId) <= 0
  ) {
    throw new Error(
      "A valid contact notification ID is required"
    );
  }

  if (
    confirmation !== "SEND" ||
    process.argv.length !== 4
  ) {
    throw new Error(
      "Explicit SEND confirmation is required"
    );
  }

  return Number(rawId);
}

function validateEnvironment(notificationId) {
  const requiredDisabledFlags = [
    "BOOKING_PRODUCTION_ENABLED",
    "CONTACT_PRODUCTION_ENABLED",
    "BOOKING_NOTIFICATION_TEST_MODE",
    "CONTACT_NOTIFICATION_TEST_MODE",
  ];

  for (const flag of requiredDisabledFlags) {
    if (process.env[flag] !== "false") {
      throw new Error(
        "Controlled testing requires " +
        flag +
        "=false"
      );
    }
  }

  const rawBoundary =
    process.env.CONTACT_PRODUCTION_AFTER_ID || "";

  if (
    !/^\d+$/.test(rawBoundary) ||
    !Number.isSafeInteger(Number(rawBoundary))
  ) {
    throw new Error(
      "Invalid contact production boundary"
    );
  }

  const boundary = Number(rawBoundary);

  if (notificationId <= boundary) {
    throw new Error(
      "Historical contact notification processing is prohibited"
    );
  }

  const recipient = String(
    process.env.CONTACT_NOTIFICATION_TEST_EMAIL || ""
  ).trim();

  const productionRecipient = String(
    process.env.CONTACT_NOTIFICATION_EMAIL || ""
  ).trim();

  if (!recipient) {
    throw new Error(
      "Authorized contact test recipient is not configured"
    );
  }

  if (!productionRecipient) {
    throw new Error(
      "Production administrator recipient is not configured"
    );
  }

  return {
    boundary,
    recipient,
  };
}

async function main() {
  let connected = false;

  try {
    const notificationId = validateArguments();

    const config =
      validateEnvironment(notificationId);

    console.log(
      "CONTROLLED CONTACT DELIVERY TEST"
    );

    console.log(
      "Notification ID:",
      notificationId
    );

    console.log(
      "Historical boundary:",
      config.boundary
    );

    console.log(
      "Authorized test recipient configured: YES"
    );

    console.log(
      "Production administrator configured: YES"
    );

    console.log(
      "Continuous polling: DISABLED"
    );

    console.log(
      "Automatic retries: DISABLED"
    );

    await connectDatabase();

    connected = true;

    process.env.CONTACT_CONTROLLED_TEST_ENABLED =
      "true";

    const result =
      await processOneProductionContactEmail({
        controlled: true,
        notificationId: notificationId,
        recipient: config.recipient,
      });

    console.log("------------------------------");

    if (result.outcome === "EMPTY") {
      console.log(
        "OUTCOME: NO ELIGIBLE NOTIFICATION"
      );

      console.log(
        "No email delivery was attempted."
      );

      process.exitCode = 2;
      return;
    }

    if (result.outcome === "FAILED") {
      console.error(
        "OUTCOME: FAILED"
      );

      console.error(
        "Notification ID:",
        result.notificationId
      );

      console.error(
        "Error code:",
        result.errorCode
      );

      console.error(
        "Attempt count:",
        result.attemptCount
      );

      console.error(
        "Retry scheduled:",
        result.retryScheduled
      );

      process.exitCode = 1;
      return;
    }

    if (result.outcome !== "SENT") {
      throw new Error(
        "Unexpected contact notification outcome"
      );
    }

    console.log("OUTCOME: SENT");

    console.log(
      "Notification ID:",
      result.notificationId
    );

    console.log(
      "Contact message ID:",
      result.contactMessageId
    );

    console.log(
      "Event type:",
      result.eventType
    );

    console.log(
      "Provider message ID:",
      result.providerMessageId
    );

    console.log(
      "CONTROLLED CONTACT DELIVERY COMPLETED"
    );

  } catch (error) {
    console.error(
      "CONTROLLED CONTACT TEST ERROR:",
      error.code || error.message
    );

    process.exitCode = 1;

  } finally {
    delete process.env.CONTACT_CONTROLLED_TEST_ENABLED;

    if (connected) {
      try {
        await getPool().close();

        console.log(
          "DATABASE CONNECTION CLOSED"
        );

      } catch (closeError) {
        console.error(
          "DATABASE CONNECTION CLOSE FAILED:",
          closeError.code || closeError.message
        );

        process.exitCode = 1;
      }
    }
  }
}

void main();