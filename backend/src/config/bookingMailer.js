const nodemailer = require("nodemailer");

let transporter;

const getBookingMailer = () => {
  const {
    BOOKING_SMTP_HOST,
    BOOKING_SMTP_PORT,
    BOOKING_SMTP_USER,
    BOOKING_SMTP_PASSWORD,
    BOOKING_MAIL_FROM,
  } = process.env;

  if (
    !BOOKING_SMTP_HOST ||
    !BOOKING_SMTP_PORT ||
    !BOOKING_SMTP_USER ||
    !BOOKING_SMTP_PASSWORD ||
    !BOOKING_MAIL_FROM
  ) {
    throw new Error(
      "Booking SMTP configuration is incomplete"
    );
  }

  const port = Number(BOOKING_SMTP_PORT);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("Invalid booking SMTP port");
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: BOOKING_SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port !== 465,

      auth: {
        user: BOOKING_SMTP_USER,
        pass: BOOKING_SMTP_PASSWORD,
      },

      connectionTimeout: 20000,
      greetingTimeout: 20000,
      socketTimeout: 25000,

      tls: {
        rejectUnauthorized: true,
      },
    });
  }

  return transporter;
};

module.exports = {
  getBookingMailer,
};