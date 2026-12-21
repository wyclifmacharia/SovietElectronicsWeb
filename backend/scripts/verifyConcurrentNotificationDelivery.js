const path = require("path");
const { fork } = require("node:child_process");

require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

function validateArguments() {
  const notificationType =
    String(process.argv[2] || "").toUpperCase();

  const rawId = process.argv[3] || "";

  const confirmation =
    process.argv[4] || "";

  if (
    notificationType !== "BOOKING" &&
    notificationType !== "CONTACT"
  ) {
    throw new Error(
      "Notification type must be BOOKING or CONTACT"
    );
  }

  if (
    !/^\d+$/.test(rawId) ||
    !Number.isSafeInteger(Number(rawId)) ||
    Number(rawId) <= 0
  ) {
    throw new Error(
      "A valid notification ID is required"
    );
  }

  if (
    confirmation !== "SEND" ||
    process.argv.length !== 5
  ) {
    throw new Error(
      "Explicit SEND confirmation is required"
    );
  }

  return {
    notificationType,
    notificationId: Number(rawId),
  };
}

function validateEnvironment(config) {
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

  const rawBoundary =
    process.env[
      config.notificationType +
      "_PRODUCTION_AFTER_ID"
    ] || "";

  if (
    !/^\d+$/.test(rawBoundary) ||
    !Number.isSafeInteger(Number(rawBoundary))
  ) {
    throw new Error(
      "Invalid production boundary"
    );
  }

  const boundary = Number(rawBoundary);

  if (config.notificationId <= boundary) {
    throw new Error(
      "Historical notification processing is prohibited"
    );
  }

  const recipient = String(
    process.env[
      config.notificationType +
      "_NOTIFICATION_TEST_EMAIL"
    ] || ""
  ).trim();

  if (!recipient) {
    throw new Error(
      "Authorized test recipient is not configured"
    );
  }

  return boundary;
}

function runConcurrentTest(config) {
  return new Promise((resolve, reject) => {
    const children = [];
    const ready = new Set();
    const results = new Map();
    const exits = new Map();

    let released = false;
    let settled = false;
    let startupTimer;

    function fail(error) {
      if (settled) {
        return;
      }

      settled = true;

      clearTimeout(startupTimer);

      for (const child of children) {
        if (!released && child.connected) {
          child.disconnect();
        }
      }

      reject(error);
    }

    function checkCompletion() {
      if (settled || exits.size !== 2) {
        return;
      }

      if (results.size !== 2) {
        fail(
          new Error(
            "One or more child results are missing"
          )
        );

        return;
      }

      settled = true;

      clearTimeout(startupTimer);

      resolve(
        Array.from(results.entries()).map(
          ([label, message]) => ({
            label,
            ...message,
            exitCode: exits.get(label),
          })
        )
      );
    }

    function releaseChildren() {
      if (
        settled ||
        released ||
        ready.size !== 2
      ) {
        return;
      }

      released = true;

      clearTimeout(startupTimer);

      console.log(
        "Both independent processes are READY"
      );

      console.log(
        "Releasing synchronization barrier"
      );

      for (const child of children) {
        child.send(
          { type: "START" },
          (error) => {
            if (error) {
              console.error(
                "START dispatch failed:",
                error.message
              );

              if (child.connected) {
                child.disconnect();
              }
            }
          }
        );
      }
    }

    startupTimer = setTimeout(() => {
      fail(
        new Error(
          "Children did not become ready within 30 seconds"
        )
      );
    }, 30000);

    for (const label of ["A", "B"]) {
      const child = fork(
        path.resolve(
          __dirname,
          "concurrentNotificationTestChild.js"
        ),
        [],
        {
          stdio: [
            "ignore",
            "inherit",
            "inherit",
            "ipc",
          ],
          env: {
            ...process.env,
            BOOKING_CONTROLLED_TEST_ENABLED:
              "false",
            CONTACT_CONTROLLED_TEST_ENABLED:
              "false",
          },
        }
      );

      children.push(child);

      child.on("message", (message) => {
        if (message.type === "READY") {
          ready.add(label);

          console.log(
            "Process " + label +
            " READY. PID:",
            message.pid
          );

          releaseChildren();
          return;
        }

        if (message.type === "RESULT") {
          results.set(label, message);
          return;
        }

        if (message.type === "ERROR") {
          console.error(
            "Process " + label + " ERROR:",
            message.error
          );

          if (!released) {
            fail(
              new Error(
                "Child initialization failed"
              )
            );
          }
        }
      });

      child.on("error", (error) => {
        if (!released) {
          fail(error);
        } else {
          console.error(
            "Child process error:",
            error.message
          );
        }
      });

      child.on("exit", (code, signal) => {
        exits.set(label, code);

        console.log(
          "Process " + label +
          " exited:",
          code,
          signal || ""
        );

        if (!released && !settled) {
          fail(
            new Error(
              "Child exited before synchronization"
            )
          );

          return;
        }

        checkCompletion();
      });

      child.send(
        {
          type: "INIT",
          notificationType:
            config.notificationType,
          notificationId:
            config.notificationId,
        },
        (error) => {
          if (error) {
            fail(error);
          }
        }
      );
    }
  });
}

async function main() {
  try {
    const config = validateArguments();

    const boundary =
      validateEnvironment(config);

    console.log(
      "CONTROLLED CONCURRENT NOTIFICATION TEST"
    );

    console.log(
      "Notification type:",
      config.notificationType
    );

    console.log(
      "Notification ID:",
      config.notificationId
    );

    console.log(
      "Historical boundary:",
      boundary
    );

    console.log(
      "Independent processes: 2"
    );

    console.log(
      "Continuous polling: DISABLED"
    );

    console.log(
      "Automatic retries: DISABLED"
    );

    const results =
      await runConcurrentTest(config);

    console.log(
      "------------------------------"
    );

    for (const item of results) {
      console.log(
        "Process:",
        item.label
      );

      console.log(
        "PID:",
        item.pid
      );

      console.log(
        "Outcome:",
        item.result.outcome
      );

      console.log(
        "Started:",
        item.startedAt
      );

      console.log(
        "Finished:",
        item.finishedAt
      );

      console.log(
        "Exit code:",
        item.exitCode
      );

      if (item.result.providerMessageId) {
        console.log(
          "Provider message ID:",
          item.result.providerMessageId
        );
      }

      console.log(
        "------------------------------"
      );
    }

    const sent = results.filter(
      (item) =>
        item.result.outcome === "SENT" &&
        item.exitCode === 0 &&
        String(item.result.notificationId) ===
          String(config.notificationId)
    );

    const empty = results.filter(
      (item) =>
        item.result.outcome === "EMPTY" &&
        item.exitCode === 2
    );

    console.log(
      "Successful deliveries:",
      sent.length
    );

    console.log(
      "Rejected claims:",
      empty.length
    );

    if (
      sent.length === 1 &&
      empty.length === 1
    ) {
      console.log(
        "CONCURRENT NOTIFICATION TEST PASSED"
      );

      process.exitCode = 0;

    } else {
      console.error(
        "CONCURRENT NOTIFICATION TEST DID NOT PASS"
      );

      process.exitCode = 1;
    }

  } catch (error) {
    console.error(
      "CONCURRENT TEST ERROR:",
      error.code || error.message
    );

    process.exitCode = 1;
  }
}

void main();