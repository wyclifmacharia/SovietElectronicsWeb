const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const {
  connectDatabase,
  getPool,
} = require("../src/config/db");

let connected = false;
let started = false;
let configuration = null;
let readyTimer = null;

function validateEnvironment() {
  const flags = [
    "BOOKING_PRODUCTION_ENABLED",
    "CONTACT_PRODUCTION_ENABLED",
    "BOOKING_NOTIFICATION_TEST_MODE",
    "CONTACT_NOTIFICATION_TEST_MODE",
  ];

  for (const flag of flags) {
    if (process.env[flag] !== "false") {
      throw new Error(
        "Controlled concurrency testing requires " +
        flag +
        "=false"
      );
    }
  }
}

function validateConfiguration(message) {
  validateEnvironment();

  if (
    message.notificationType !== "BOOKING" &&
    message.notificationType !== "CONTACT"
  ) {
    throw new Error(
      "Invalid notification type"
    );
  }

  const notificationId = message.notificationId;

  if (
    !Number.isSafeInteger(notificationId) ||
    notificationId <= 0
  ) {
    throw new Error(
      "Invalid notification ID"
    );
  }

  const prefix = message.notificationType;

  const rawBoundary =
    process.env[
      prefix + "_PRODUCTION_AFTER_ID"
    ] || "";

  if (
    !/^\d+$/.test(rawBoundary) ||
    !Number.isSafeInteger(Number(rawBoundary))
  ) {
    throw new Error(
      "Invalid production boundary"
    );
  }

  if (notificationId <= Number(rawBoundary)) {
    throw new Error(
      "Historical notification processing is prohibited"
    );
  }

  const recipient = String(
    process.env[
      prefix + "_NOTIFICATION_TEST_EMAIL"
    ] || ""
  ).trim();

  if (!recipient) {
    throw new Error(
      "Authorized test recipient is not configured"
    );
  }

  return {
    notificationType: prefix,
    notificationId,
    recipient,
  };
}

function sendMessage(message) {
  return new Promise((resolve, reject) => {
    if (!process.connected) {
      reject(
        new Error("Coordinator disconnected")
      );
      return;
    }

    process.send(message, (error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

async function closeDatabase() {
  if (connected) {
    await getPool().close();
    connected = false;
  }
}

async function finish(message, exitCode) {
  clearTimeout(readyTimer);

  delete process.env.BOOKING_CONTROLLED_TEST_ENABLED;
  delete process.env.CONTACT_CONTROLLED_TEST_ENABLED;

  try {
    await closeDatabase();
  } catch (error) {
    message = {
      type: "ERROR",
      error: "Database connection closure failed",
    };

    exitCode = 1;
  }

  process.exitCode = exitCode;

  try {
    await sendMessage(message);
  } catch {
    process.exitCode = 1;
  }

  if (process.connected) {
    process.disconnect();
  }
}

async function initialize(message) {
  if (configuration !== null) {
    throw new Error(
      "Child process already initialized"
    );
  }

  configuration =
    validateConfiguration(message);

  await connectDatabase();

  connected = true;

  readyTimer = setTimeout(() => {
    if (!started) {
      void finish(
        {
          type: "ERROR",
          error: "Synchronization timeout",
        },
        1
      );
    }
  }, 30000);

  await sendMessage({
    type: "READY",
    pid: process.pid,
  });
}

async function executeTest() {
  if (!configuration || !connected) {
    throw new Error(
      "Child process is not ready"
    );
  }

  if (started) {
    throw new Error(
      "Duplicate execution command"
    );
  }

  started = true;

  clearTimeout(readyTimer);

  validateEnvironment();

  const startedAt =
    new Date().toISOString();

  let result;

  if (
    configuration.notificationType === "BOOKING"
  ) {
    const {
      processOneProductionBookingEmail,
    } = require(
      "../src/services/bookingProductionEmailService"
    );

    process.env.BOOKING_CONTROLLED_TEST_ENABLED =
      "true";

    result =
      await processOneProductionBookingEmail({
        controlled: true,
        notificationId:
          configuration.notificationId,
        recipient:
          configuration.recipient,
      });

  } else {
    const {
      processOneProductionContactEmail,
    } = require(
      "../src/services/contactProductionEmailService"
    );

    process.env.CONTACT_CONTROLLED_TEST_ENABLED =
      "true";

    result =
      await processOneProductionContactEmail({
        controlled: true,
        notificationId:
          configuration.notificationId,
        recipient:
          configuration.recipient,
      });
  }

  const finishedAt =
    new Date().toISOString();

  const exitCode =
    result.outcome === "SENT"
      ? 0
      : result.outcome === "EMPTY"
        ? 2
        : 1;

  await finish(
    {
      type: "RESULT",
      pid: process.pid,
      startedAt,
      finishedAt,
      result,
    },
    exitCode
  );
}

async function handleMessage(message) {
  try {
    if (message.type === "INIT") {
      await initialize(message);
      return;
    }

    if (message.type === "START") {
      await executeTest();
      return;
    }

    throw new Error(
      "Unknown coordinator command"
    );

  } catch (error) {
    await finish(
      {
        type: "ERROR",
        pid: process.pid,
        error: error.code || error.message,
      },
      1
    );
  }
}

if (typeof process.send !== "function") {
  console.error(
    "This script must be started by the concurrency coordinator"
  );

  process.exitCode = 1;

} else {
  process.on("message", (message) => {
    void handleMessage(message);
  });

  process.on("disconnect", () => {
    clearTimeout(readyTimer);

    if (!started) {
      void closeDatabase().catch(() => {
        process.exitCode = 1;
      });
    }
  });
}