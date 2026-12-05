const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const {
  getBookingMailer,
} = require("../src/config/bookingMailer");

const verify = async () => {
  try {
    const mailer = getBookingMailer();

    await mailer.verify();

    console.log(
      "BOOKING SMTP CONNECTION VERIFIED"
    );

  } catch (error) {
    console.error(
      "SMTP verification failed:",
      error.code || error.message
    );

    process.exitCode = 1;
  }
};

verify();