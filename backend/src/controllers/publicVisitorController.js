
const {
  recordVisitor,
} = require("../services/visitorTrackingService");

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const trackVisitor = async (req, res, next) => {
  try {
    const visitorId = req.body?.visitorId;

    if (
      typeof visitorId !== "string" ||
      !UUID_V4_REGEX.test(visitorId)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid visitor identifier is required.",
      });
    }

    await recordVisitor(visitorId);

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  trackVisitor,
};
