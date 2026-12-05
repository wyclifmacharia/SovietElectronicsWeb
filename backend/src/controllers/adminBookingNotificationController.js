const {
  processOneTestBookingEmail,
} = require("../services/bookingEmailService");

const processOneBookingNotification = async (
  req,
  res,
  next
) => {
  try {
    if (
      process.env.BOOKING_NOTIFICATION_TEST_MODE !== "true"
    ) {
      return res.status(403).json({
        success: false,
        message: "Test email processing is disabled",
      });
    }

    const result = await processOneTestBookingEmail();

    if (result.outcome === "FAILED") {
      return res.status(502).json({
        success: false,
        message: "Email delivery attempt failed",
        notificationId: result.notificationId,
        errorCode: result.errorCode,
      });
    }

    return res.status(200).json({
      success: true,
      ...result,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  processOneBookingNotification,
};