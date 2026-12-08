const {
  getAdminContactMessages,
  getAdminContactMessageById,
} = require("../services/adminContactMessageService");

const VALID_STATUSES = [
  "NEW",
  "READ",
  "REPLIED",
  "ARCHIVED",
];

// ==========================================
// LIST CONTACT MESSAGES
// ==========================================

const listContactMessages = async (
  req,
  res,
  next
) => {
  try {
    const pageInput = req.query.page ?? "1";
    const limitInput = req.query.limit ?? "10";

    // Validate pagination parameters.
    if (
      typeof pageInput !== "string" ||
      !/^[1-9]\d*$/.test(pageInput) ||
      Number(pageInput) > 1000000
    ) {
      return res.status(400).json({
        success: false,
        message: "Page must be a positive integer",
      });
    }

    if (
      typeof limitInput !== "string" ||
      !/^[1-9]\d*$/.test(limitInput) ||
      Number(limitInput) > 100
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Limit must be between 1 and 100",
      });
    }

    const page = Number(pageInput);
    const limit = Number(limitInput);

    // Validate status filter.
    const rawStatus = req.query.status;

    if (
      rawStatus !== undefined &&
      typeof rawStatus !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid status filter",
      });
    }

    const status = rawStatus
      ? rawStatus.trim().toUpperCase()
      : null;

    if (
      status &&
      !VALID_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid contact message status",
      });
    }

    // Validate search text.
    const rawSearch = req.query.search ?? "";

    if (
      typeof rawSearch !== "string" ||
      rawSearch.length > 120
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Search must be a string of at most 120 characters",
      });
    }

    const search = rawSearch.trim();

    const result = await getAdminContactMessages({
      page,
      limit,
      status,
      search,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET CONTACT MESSAGE DETAILS
// ==========================================

const getContactMessageDetails = async (
  req,
  res,
  next
) => {
  try {
    const id = req.params.id;

    if (
      !/^[1-9]\d*$/.test(id) ||
      !Number.isSafeInteger(Number(id))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid contact message ID",
      });
    }

    const message = await getAdminContactMessageById(
      Number(id)
    );

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: message,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  listContactMessages,
  getContactMessageDetails,
};